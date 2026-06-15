from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field
from app.models import EventStatus


class EventBase(BaseModel):
    name: str = Field(..., max_length=255)
    description: Optional[str] = Field(None, max_length=1000)
    location: Optional[str] = Field(None, max_length=500)
    start_time: datetime
    end_time: datetime
    status: EventStatus = EventStatus.ACTIVE


class EventCreate(EventBase):
    pass


class EventUpdate(BaseModel):
    name: Optional[str] = Field(None, max_length=255)
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    status: Optional[EventStatus] = None


class EventResponse(EventBase):
    id: int
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class RegistrationBase(BaseModel):
    event_id: int
    name: str = Field(..., max_length=100)
    mobile: str = Field(..., max_length=20)
    email: EmailStr
    company: Optional[str] = Field(None, max_length=255)
    position: Optional[str] = Field(None, max_length=100)
    industry: Optional[str] = Field(None, max_length=100)


class RegistrationCreate(BaseModel):
    event_id: Optional[int] = None
    name: str = Field(..., max_length=100)
    mobile: str = Field(..., max_length=20)
    email: EmailStr
    company: Optional[str] = Field(None, max_length=255)
    position: Optional[str] = Field(None, max_length=100)
    industry: Optional[str] = Field(None, max_length=100)


class RegistrationResponse(RegistrationBase):
    id: int
    qrcode_token: str
    created_at: datetime
    qrcode_base64: Optional[str] = None

    class Config:
        from_attributes = True


class RegistrationListResponse(BaseModel):
    id: int
    event_id: int
    name: str
    mobile: str
    email: EmailStr
    company: Optional[str]
    position: Optional[str]
    industry: Optional[str]
    qrcode_token: str
    signed_in: bool = False
    created_at: datetime

    class Config:
        from_attributes = True


class PaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[RegistrationListResponse]


class SignInLogResponse(BaseModel):
    id: int
    registration_id: int
    sign_in_time: datetime
    ip_address: Optional[str]

    class Config:
        from_attributes = True


class IndustryStats(BaseModel):
    industry: str
    count: int


class StatsResponse(BaseModel):
    total_registrations: int
    total_events: int
    total_sign_ins: int
    industry_distribution: List[IndustryStats]


class SignInRequest(BaseModel):
    qrcode_token: str


class SignInSuccessResponse(BaseModel):
    success: bool = True
    message: str
    name: str
    company: Optional[str] = None
    position: Optional[str] = None
    sign_in_time: datetime


class SignInLogItem(BaseModel):
    id: int
    registration_id: int
    name: str
    mobile: str
    company: Optional[str]
    position: Optional[str]
    event_name: str
    sign_in_time: datetime
    ip_address: Optional[str]


class SignInLogPaginatedResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[SignInLogItem]


class SignInTrendItem(BaseModel):
    time: str
    count: int


class RecentSignInItem(BaseModel):
    name: str
    position: Optional[str]
    company: Optional[str]
    industry: Optional[str]
    sign_in_time: str


class PositionDistributionItem(BaseModel):
    name: str
    value: int


class IndustryDistributionItem(BaseModel):
    name: str
    value: int


class HourlyDistributionItem(BaseModel):
    time: str
    count: int


class RealtimeDataItem(BaseModel):
    time: str
    count: int


class SignInDashboardResponse(BaseModel):
    total_registrations: int
    signed_in_count: int
    sign_in_rate: float
    trend_data: List[SignInTrendItem]
    realtime_data: List[RealtimeDataItem]
    recent_sign_ins: List[RecentSignInItem]
    position_distribution: List[PositionDistributionItem]
    industry_distribution: List[IndustryDistributionItem]
    hourly_distribution: List[HourlyDistributionItem]
