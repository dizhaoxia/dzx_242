import os
import io
import csv
import json
import asyncio
from typing import List, Optional
from datetime import datetime
from dotenv import load_dotenv
from fastapi import FastAPI, Depends, HTTPException, WebSocket, WebSocketDisconnect, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db, engine, Base
from app import crud, schemas
from app.utils import generate_qrcode_base64, verify_mobile, verify_signed_qrcode_payload, generate_signed_qrcode_payload
import pandas as pd

load_dotenv()

app = FastAPI(title="Event Registration API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)

    async def broadcast(self, message: dict):
        for connection in self.active_connections:
            try:
                await connection.send_json(message)
            except Exception:
                pass


manager = ConnectionManager()

default_theme = {
    "primary_color": "#667eea",
    "secondary_color": "#764ba2",
    "success_color": "#10b981",
    "warning_color": "#f59e0b",
    "danger_color": "#ef4444",
    "info_color": "#3b82f6",
    "background_color": "#0f172a",
    "card_background": "rgba(30, 41, 59, 0.8)",
}

theme_settings = default_theme.copy()


async def broadcast_stats():
    async with engine.connect() as conn:
        from sqlalchemy.ext.asyncio import AsyncSession
        async for db in get_db():
            while True:
                try:
                    stats = await crud.get_stats(db)
                    dashboard_stats = await crud.get_sign_in_dashboard(db)
                    await manager.broadcast({
                        "type": "stats_update",
                        "data": stats
                    })
                    await manager.broadcast({
                        "type": "dashboard_update",
                        "data": dashboard_stats
                    })
                except Exception:
                    pass
                await asyncio.sleep(5)
            break


@app.on_event("startup")
async def startup_event():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    asyncio.create_task(broadcast_stats())


@app.post("/api/events", response_model=schemas.EventResponse)
async def create_event(event_in: schemas.EventCreate, db: AsyncSession = Depends(get_db)):
    return await crud.create_event(db, event_in)


@app.get("/api/events", response_model=List[schemas.EventResponse])
async def get_events(db: AsyncSession = Depends(get_db)):
    return await crud.get_events(db)


@app.put("/api/events/{event_id}", response_model=schemas.EventResponse)
async def update_event(
    event_id: int, event_in: schemas.EventUpdate, db: AsyncSession = Depends(get_db)
):
    event = await crud.update_event(db, event_id, event_in)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return event


@app.get("/api/registrations/check")
async def check_registration_unique(
    field: str = Query(..., description="Field to check: mobile or email"),
    value: str = Query(..., description="Value to check"),
    event_id: Optional[int] = Query(None, description="Event ID"),
    db: AsyncSession = Depends(get_db),
):
    if not event_id:
        events = await crud.get_events(db)
        if events:
            event_id = events[0].id
        else:
            return {"exists": False}
    
    if field == "mobile":
        exists = await crud.check_duplicate_registration(db, event_id, value, "")
    elif field == "email":
        exists = await crud.check_duplicate_registration(db, event_id, "", value)
    else:
        raise HTTPException(status_code=400, detail="Invalid field")
    
    return {"exists": exists}


@app.get("/api/registrations/ticket/{token}", response_model=schemas.RegistrationResponse)
async def get_registration_ticket(token: str, db: AsyncSession = Depends(get_db)):
    registration = await crud.get_registration_by_token(db, token)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    signed_payload = generate_signed_qrcode_payload(registration.qrcode_token)
    qrcode_base64 = generate_qrcode_base64(signed_payload)
    response = schemas.RegistrationResponse.model_validate(registration)
    response.qrcode_base64 = qrcode_base64
    return response


@app.post("/api/registrations", response_model=schemas.RegistrationResponse)
async def create_registration(reg_in: schemas.RegistrationCreate, db: AsyncSession = Depends(get_db)):
    if not reg_in.event_id:
        events = await crud.get_events(db)
        if events:
            reg_in.event_id = events[0].id
        else:
            raise HTTPException(status_code=400, detail="No active event found")
    
    event = await crud.get_event_by_id(db, reg_in.event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    if not verify_mobile(reg_in.mobile):
        raise HTTPException(status_code=400, detail="Invalid mobile number")

    duplicate = await crud.check_duplicate_registration(
        db, reg_in.event_id, reg_in.mobile, reg_in.email
    )
    if duplicate:
        raise HTTPException(
            status_code=400, detail="Mobile or email already registered for this event"
        )

    registration = await crud.create_registration(db, reg_in)
    signed_payload = generate_signed_qrcode_payload(registration.qrcode_token)
    qrcode_base64 = generate_qrcode_base64(signed_payload)

    response = schemas.RegistrationResponse.model_validate(registration)
    response.qrcode_base64 = qrcode_base64
    return response


@app.post("/api/events/{event_id}/set-current")
async def set_current_event(event_id: int, db: AsyncSession = Depends(get_db)):
    event = await crud.get_event_by_id(db, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    events = await crud.get_events(db)
    for e in events:
        if e.id == event_id:
            e.status = "active"
        else:
            e.status = "inactive"
        await db.commit()
    
    return {"message": "Current event set successfully", "event_id": event_id}


@app.delete("/api/events/{event_id}")
async def delete_event(event_id: int, db: AsyncSession = Depends(get_db)):
    event = await crud.get_event_by_id(db, event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    await db.delete(event)
    await db.commit()
    return {"message": "Event deleted successfully"}


@app.get("/api/stats/dashboard")
async def get_dashboard_stats(db: AsyncSession = Depends(get_db)):
    stats = await crud.get_stats(db)
    
    from datetime import datetime, timedelta
    
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    hour_start = datetime(now.year, now.month, now.day, now.hour)
    
    total = stats["total_registrations"]
    
    all_registrations, _ = await crud.get_registrations(db, limit=10000)
    
    today_count = sum(1 for r in all_registrations if r.created_at >= today_start)
    hour_count = sum(1 for r in all_registrations if r.created_at >= hour_start)
    
    hours_since_start = max(1, (now - all_registrations[-1].created_at).total_seconds() / 3600) if all_registrations else 1
    avg_per_hour = round(total / hours_since_start, 1) if total > 0 else 0
    
    trend_data = []
    for i in range(23, -1, -1):
        hour_time = datetime(now.year, now.month, now.day, now.hour) - timedelta(hours=i)
        next_hour = hour_time + timedelta(hours=1)
        count = sum(1 for r in all_registrations if hour_time <= r.created_at < next_hour)
        trend_data.append({
            "time": hour_time.strftime("%H:00"),
            "count": count
        })
    
    industries = [
        {"name": item["industry"], "value": item["count"]}
        for item in stats["industry_distribution"]
    ]
    
    positions_count = {"CEO/创始人": 0, "CTO/技术总监": 0, "部门经理": 0, "工程师": 0, "其他": 0}
    for r in all_registrations:
        pos = r.position or "其他"
        if "CEO" in pos or "创始人" in pos:
            positions_count["CEO/创始人"] += 1
        elif "CTO" in pos or "技术总监" in pos:
            positions_count["CTO/技术总监"] += 1
        elif "经理" in pos or "总监" in pos:
            positions_count["部门经理"] += 1
        elif "工程师" in pos or "开发" in pos or "程序员" in pos:
            positions_count["工程师"] += 1
        else:
            positions_count["其他"] += 1
    
    recent = []
    for r in sorted(all_registrations, key=lambda x: x.created_at, reverse=True)[:10]:
        recent.append({
            "name": r.name,
            "company": r.company or "",
            "position": r.position or "",
            "industry": r.industry or "",
            "time": r.created_at.strftime("%Y-%m-%d %H:%M:%S")
        })
    
    return {
        "total": total,
        "today": today_count,
        "thisHour": hour_count,
        "avgPerHour": avg_per_hour,
        "events": stats["total_events"],
        "industries": industries,
        "trendData": trend_data,
        "positions": {
            "CEO": positions_count["CEO/创始人"],
            "CTO": positions_count["CTO/技术总监"],
            "Manager": positions_count["部门经理"],
            "Engineer": positions_count["工程师"],
            "Other": positions_count["其他"]
        },
        "recentRegistrations": recent
    }


@app.get("/api/registrations", response_model=schemas.PaginatedResponse)
async def get_registrations(
    event_id: Optional[int] = Query(None, description="Filter by event ID"),
    search: Optional[str] = Query(None, description="Search by name, mobile, email, company"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    db: AsyncSession = Depends(get_db),
):
    skip = (page - 1) * page_size
    items, total = await crud.get_registrations(
        db, event_id=event_id, search=search, skip=skip, limit=page_size
    )
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": items,
    }


@app.get("/api/registrations/{token}", response_model=schemas.RegistrationResponse)
async def get_registration_by_token(token: str, db: AsyncSession = Depends(get_db)):
    registration = await crud.get_registration_by_token(db, token)
    if not registration:
        raise HTTPException(status_code=404, detail="Registration not found")

    signed_payload = generate_signed_qrcode_payload(registration.qrcode_token)
    qrcode_base64 = generate_qrcode_base64(signed_payload)
    response = schemas.RegistrationResponse.model_validate(registration)
    response.qrcode_base64 = qrcode_base64
    return response


@app.get("/api/registrations/export")
async def export_registrations(db: AsyncSession = Depends(get_db)):
    registrations = await crud.get_all_registrations_for_export(db)

    data = []
    for reg in registrations:
        data.append({
            "ID": reg.id,
            "活动ID": reg.event_id,
            "姓名": reg.name,
            "手机号": reg.mobile,
            "邮箱": reg.email,
            "公司": reg.company or "",
            "职位": reg.position or "",
            "行业": reg.industry or "",
            "是否已签到": "是" if reg.signed_in else "否",
            "二维码Token": reg.qrcode_token,
            "注册时间": reg.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        })

    df = pd.DataFrame(data)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(df.columns.tolist())
    for _, row in df.iterrows():
        writer.writerow(row.tolist())

    output.seek(0)

    filename = f"registrations_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        output,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@app.get("/api/stats", response_model=schemas.StatsResponse)
async def get_stats(db: AsyncSession = Depends(get_db)):
    return await crud.get_stats(db)


@app.get("/api/settings/theme")
async def get_theme_settings():
    return theme_settings


@app.put("/api/settings/theme")
async def update_theme_settings(theme: dict):
    global theme_settings
    for key, value in theme.items():
        if key in theme_settings and value:
            theme_settings[key] = value

    await manager.broadcast({
        "type": "theme_update",
        "data": theme_settings
    })

    return {"message": "Theme settings updated successfully", "data": theme_settings}


@app.post("/api/sign-in", response_model=schemas.SignInSuccessResponse)
async def sign_in(sign_in_req: schemas.SignInRequest, request: Request, db: AsyncSession = Depends(get_db)):
    token = sign_in_req.qrcode_token.strip()

    verified = verify_signed_qrcode_payload(token)
    if verified.get("valid"):
        qrcode_token = verified["token"]
    else:
        qrcode_token = token

    registration = await crud.get_registration_by_token(db, qrcode_token)
    if not registration:
        raise HTTPException(status_code=404, detail="无效二维码，报名记录不存在")

    event = await crud.get_event_by_id(db, registration.event_id)
    if event:
        now = datetime.utcnow()
        if now < event.start_time:
            raise HTTPException(status_code=400, detail="活动未开始，无法签到")
        if now > event.end_time:
            raise HTTPException(status_code=400, detail="活动已结束，无法签到")

    already_signed = await crud.check_sign_in_exists(db, registration.id)
    if already_signed:
        raise HTTPException(status_code=409, detail="已签到，请勿重复签到")

    ip_address = request.client.host if request.client else None
    sign_in_log = await crud.create_sign_in_log_with_flag(db, registration.id, ip_address)

    welcome_message = f"欢迎 {registration.name} 先生/女士"
    await manager.broadcast({
        "type": "welcome",
        "data": {
            "name": registration.name,
            "company": registration.company or "",
            "position": registration.position or "",
            "message": welcome_message,
            "sign_in_time": sign_in_log.sign_in_time.strftime("%Y-%m-%d %H:%M:%S"),
        }
    })

    dashboard_stats = await crud.get_sign_in_dashboard(db, event_id=registration.event_id)
    await manager.broadcast({
        "type": "dashboard_update",
        "data": dashboard_stats
    })

    return schemas.SignInSuccessResponse(
        success=True,
        message="签到成功",
        name=registration.name,
        company=registration.company,
        position=registration.position,
        sign_in_time=sign_in_log.sign_in_time,
    )


@app.get("/api/sign-in/dashboard", response_model=schemas.SignInDashboardResponse)
async def get_sign_in_dashboard(
    event_id: Optional[int] = Query(None, description="Filter by event ID"),
    db: AsyncSession = Depends(get_db),
):
    return await crud.get_sign_in_dashboard(db, event_id=event_id)


@app.get("/api/sign-in/logs", response_model=schemas.SignInLogPaginatedResponse)
async def get_sign_in_logs(
    event_id: Optional[int] = Query(None, description="Filter by event ID"),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    search: Optional[str] = Query(None, description="Search by name or mobile"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    db: AsyncSession = Depends(get_db),
):
    start_dt = None
    end_dt = None
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format, use YYYY-MM-DD")
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format, use YYYY-MM-DD")

    skip = (page - 1) * page_size
    items, total = await crud.get_sign_in_logs(
        db, event_id=event_id, start_date=start_dt, end_date=end_dt,
        search=search, skip=skip, limit=page_size
    )
    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "items": items,
    }


@app.get("/api/sign-in/export")
async def export_sign_in_logs(
    event_id: Optional[int] = Query(None, description="Filter by event ID"),
    start_date: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    end_date: Optional[str] = Query(None, description="End date (YYYY-MM-DD)"),
    db: AsyncSession = Depends(get_db),
):
    start_dt = None
    end_dt = None
    if start_date:
        try:
            start_dt = datetime.strptime(start_date, "%Y-%m-%d")
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid start_date format")
    if end_date:
        try:
            end_dt = datetime.strptime(end_date, "%Y-%m-%d").replace(hour=23, minute=59, second=59)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid end_date format")

    logs = await crud.get_all_sign_in_logs_for_export(db, event_id=event_id, start_date=start_dt, end_date=end_dt)

    if not logs:
        raise HTTPException(status_code=404, detail="No sign-in records found")

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "姓名", "手机号", "公司", "职位", "活动名称", "签到时间", "IP地址"])
    for log in logs:
        writer.writerow([log["id"], log["name"], log["mobile"], log["company"], log["position"], log["event_name"], log["sign_in_time"], log["ip_address"]])

    output.seek(0)
    filename = f"sign_in_logs_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        output,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@app.websocket("/ws/stats")
async def websocket_stats(websocket: WebSocket, db: AsyncSession = Depends(get_db)):
    await manager.connect(websocket)
    try:
        await websocket.send_json({
            "type": "theme_update",
            "data": theme_settings
        })
        stats = await crud.get_stats(db)
        await websocket.send_json({
            "type": "stats_update",
            "data": stats
        })
        dashboard_stats = await crud.get_sign_in_dashboard(db)
        await websocket.send_json({
            "type": "dashboard_update",
            "data": dashboard_stats
        })
        while True:
            data = await websocket.receive_text()
            if data == "ping":
                stats = await crud.get_stats(db)
                await websocket.send_json({
                    "type": "stats_update",
                    "data": stats
                })
                dashboard_stats = await crud.get_sign_in_dashboard(db)
                await websocket.send_json({
                    "type": "dashboard_update",
                    "data": dashboard_stats
                })
    except WebSocketDisconnect:
        manager.disconnect(websocket)


if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 3233))
    host = os.getenv("HOST", "0.0.0.0")
    uvicorn.run("app.main:app", host=host, port=port, reload=True)
