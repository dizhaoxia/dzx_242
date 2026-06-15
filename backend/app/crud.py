from typing import List, Optional, Tuple
from datetime import datetime, timedelta
from sqlalchemy import select, func, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from app.models import Event, Registration, SignInLog
from app.schemas import EventCreate, EventUpdate, RegistrationCreate
from app.utils import generate_qrcode_token


async def create_event(db: AsyncSession, event_in: EventCreate) -> Event:
    db_event = Event(**event_in.model_dump())
    db.add(db_event)
    await db.commit()
    await db.refresh(db_event)
    return db_event


async def get_events(db: AsyncSession) -> List[Event]:
    result = await db.execute(select(Event).order_by(Event.start_time.desc()))
    return result.scalars().all()


async def get_event_by_id(db: AsyncSession, event_id: int) -> Optional[Event]:
    result = await db.execute(select(Event).where(Event.id == event_id))
    return result.scalar_one_or_none()


async def update_event(db: AsyncSession, event_id: int, event_in: EventUpdate) -> Optional[Event]:
    db_event = await get_event_by_id(db, event_id)
    if not db_event:
        return None
    update_data = event_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_event, key, value)
    await db.commit()
    await db.refresh(db_event)
    return db_event


async def check_duplicate_registration(
    db: AsyncSession, event_id: int, mobile: str, email: str) -> bool:
    result = await db.execute(
        select(Registration).where(
            and_(
                Registration.event_id == event_id,
                or_(Registration.mobile == mobile, Registration.email == email),
            )
        )
    )
    return result.scalar_one_or_none() is not None


async def create_registration(db: AsyncSession, reg_in: RegistrationCreate) -> Registration:
    token = generate_qrcode_token(f"{reg_in.event_id}{reg_in.mobile}{reg_in.email}")
    db_reg = Registration(**reg_in.model_dump(), qrcode_token=token)
    db.add(db_reg)
    await db.commit()
    await db.refresh(db_reg)
    return db_reg


async def get_registrations(
    db: AsyncSession,
    event_id: Optional[int] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> Tuple[List[Registration], int]:
    query = select(Registration)
    if event_id:
        query = query.where(Registration.event_id == event_id)
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                Registration.name.like(search_pattern),
                Registration.mobile.like(search_pattern),
                Registration.email.like(search_pattern),
                Registration.company.like(search_pattern),
            )
        )
    count_query = select(func.count()).select_from(query.subquery())
    total = await db.execute(count_query)
    total = total.scalar()

    query = query.order_by(Registration.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    items = result.scalars().all()
    return items, total


async def get_registration_by_token(db: AsyncSession, token: str) -> Optional[Registration]:
    result = await db.execute(select(Registration).where(Registration.qrcode_token == token))
    return result.scalar_one_or_none()


async def get_all_registrations_for_export(db: AsyncSession) -> List[Registration]:
    result = await db.execute(select(Registration).order_by(Registration.created_at.desc()))
    return result.scalars().all()


async def create_sign_in_log(
    db: AsyncSession, registration_id: int, ip_address: Optional[str] = None
) -> SignInLog:
    db_log = SignInLog(registration_id=registration_id, ip_address=ip_address)
    db.add(db_log)
    await db.commit()
    await db.refresh(db_log)
    return db_log


async def get_stats(db: AsyncSession) -> dict:
    total_registrations = await db.execute(select(func.count(Registration.id)))
    total_registrations = total_registrations.scalar()

    total_events = await db.execute(select(func.count(Event.id)))
    total_events = total_events.scalar()

    total_sign_ins = await db.execute(select(func.count(SignInLog.id)))
    total_sign_ins = total_sign_ins.scalar()

    industry_query = (
        select(Registration.industry, func.count(Registration.id).label("count"))
        .where(Registration.industry.isnot(None))
        .group_by(Registration.industry)
        .order_by(func.count(Registration.id).desc())
    )
    industry_result = await db.execute(industry_query)
    industry_distribution = [
        {"industry": row[0], "count": row[1]}
        for row in industry_result.all()
    ]

    return {
        "total_registrations": total_registrations,
        "total_events": total_events,
        "total_sign_ins": total_sign_ins,
        "industry_distribution": industry_distribution,
    }


async def check_sign_in_exists(db: AsyncSession, registration_id: int) -> bool:
    result = await db.execute(
        select(SignInLog).where(SignInLog.registration_id == registration_id)
    )
    return result.scalar_one_or_none() is not None


async def create_sign_in_log_with_flag(
    db: AsyncSession, registration_id: int, ip_address: Optional[str] = None
) -> SignInLog:
    db_log = SignInLog(registration_id=registration_id, ip_address=ip_address)
    db.add(db_log)

    result = await db.execute(
        select(Registration).where(Registration.id == registration_id)
    )
    registration = result.scalar_one_or_none()
    if registration:
        registration.signed_in = True

    await db.commit()
    await db.refresh(db_log)
    return db_log


async def get_sign_in_logs(
    db: AsyncSession,
    event_id: Optional[int] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
) -> Tuple[List[dict], int]:
    query = (
        select(SignInLog, Registration, Event)
        .join(Registration, SignInLog.registration_id == Registration.id)
        .join(Event, Registration.event_id == Event.id)
    )

    if event_id:
        query = query.where(Registration.event_id == event_id)
    if start_date:
        query = query.where(SignInLog.sign_in_time >= start_date)
    if end_date:
        query = query.where(SignInLog.sign_in_time <= end_date)
    if search:
        search_pattern = f"%{search}%"
        query = query.where(
            or_(
                Registration.name.like(search_pattern),
                Registration.mobile.like(search_pattern),
            )
        )

    count_query = select(func.count()).select_from(query.subquery())
    total = await db.execute(count_query)
    total = total.scalar()

    query = query.order_by(SignInLog.sign_in_time.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    rows = result.all()

    items = []
    for sign_in_log, registration, event in rows:
        items.append({
            "id": sign_in_log.id,
            "registration_id": registration.id,
            "name": registration.name,
            "mobile": registration.mobile,
            "company": registration.company,
            "position": registration.position,
            "event_name": event.name,
            "sign_in_time": sign_in_log.sign_in_time,
            "ip_address": sign_in_log.ip_address,
        })

    return items, total


async def get_all_sign_in_logs_for_export(
    db: AsyncSession,
    event_id: Optional[int] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
) -> List[dict]:
    query = (
        select(SignInLog, Registration, Event)
        .join(Registration, SignInLog.registration_id == Registration.id)
        .join(Event, Registration.event_id == Event.id)
    )

    if event_id:
        query = query.where(Registration.event_id == event_id)
    if start_date:
        query = query.where(SignInLog.sign_in_time >= start_date)
    if end_date:
        query = query.where(SignInLog.sign_in_time <= end_date)

    query = query.order_by(SignInLog.sign_in_time.desc())
    result = await db.execute(query)
    rows = result.all()

    items = []
    for sign_in_log, registration, event in rows:
        items.append({
            "id": sign_in_log.id,
            "name": registration.name,
            "mobile": registration.mobile,
            "company": registration.company or "",
            "position": registration.position or "",
            "event_name": event.name,
            "sign_in_time": sign_in_log.sign_in_time.strftime("%Y-%m-%d %H:%M:%S"),
            "ip_address": sign_in_log.ip_address or "",
        })

    return items


async def get_sign_in_dashboard(db: AsyncSession, event_id: Optional[int] = None) -> dict:
    reg_query = select(func.count(Registration.id))
    signed_query = select(func.count(Registration.id)).where(Registration.signed_in == True)

    if event_id:
        reg_query = reg_query.where(Registration.event_id == event_id)
        signed_query = signed_query.where(Registration.event_id == event_id)

    total_registrations = await db.execute(reg_query)
    total_registrations = total_registrations.scalar()

    signed_in_count = await db.execute(signed_query)
    signed_in_count = signed_in_count.scalar()

    sign_in_rate = round(signed_in_count / total_registrations * 100, 1) if total_registrations > 0 else 0.0

    now = datetime.utcnow()
    one_hour_ago = now - timedelta(hours=1)
    trend_query = (
        select(SignInLog.sign_in_time)
        .join(Registration, SignInLog.registration_id == Registration.id)
        .where(SignInLog.sign_in_time >= one_hour_ago)
    )
    if event_id:
        trend_query = trend_query.where(Registration.event_id == event_id)

    trend_result = await db.execute(trend_query)
    sign_in_times = [row[0] for row in trend_result.all()]

    trend_data = []
    for i in range(5, -1, -1):
        slot_start = now - timedelta(minutes=(i + 1) * 10)
        slot_end = now - timedelta(minutes=i * 10)
        count = sum(1 for t in sign_in_times if slot_start <= t < slot_end)
        trend_data.append({
            "time": slot_start.strftime("%H:%M"),
            "count": count,
        })

    recent_query = (
        select(SignInLog, Registration)
        .join(Registration, SignInLog.registration_id == Registration.id)
        .order_by(SignInLog.sign_in_time.desc())
        .limit(20)
    )
    if event_id:
        recent_query = recent_query.where(Registration.event_id == event_id)

    recent_result = await db.execute(recent_query)
    recent_rows = recent_result.all()

    recent_sign_ins = []
    for sign_in_log, registration in recent_rows:
        recent_sign_ins.append({
            "name": registration.name,
            "position": registration.position or "",
            "company": registration.company or "",
            "sign_in_time": sign_in_log.sign_in_time.strftime("%Y-%m-%d %H:%M:%S"),
        })

    return {
        "total_registrations": total_registrations,
        "signed_in_count": signed_in_count,
        "sign_in_rate": sign_in_rate,
        "trend_data": trend_data,
        "recent_sign_ins": recent_sign_ins,
    }
