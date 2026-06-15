from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Enum, Boolean
from sqlalchemy.orm import relationship
from app.database import Base
import enum


class EventStatus(str, enum.Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"


class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(String(1000))
    location = Column(String(500))
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)
    status = Column(Enum(EventStatus), default=EventStatus.ACTIVE, nullable=False)

    registrations = relationship("Registration", back_populates="event", cascade="all, delete-orphan")


class Registration(Base):
    __tablename__ = "registrations"

    id = Column(Integer, primary_key=True, index=True)
    event_id = Column(Integer, ForeignKey("events.id"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    mobile = Column(String(20), nullable=False, index=True)
    email = Column(String(255), nullable=False, index=True)
    company = Column(String(255))
    position = Column(String(100))
    industry = Column(String(100), index=True)
    qrcode_token = Column(String(64), unique=True, nullable=False, index=True)
    signed_in = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    event = relationship("Event", back_populates="registrations")
    sign_in_logs = relationship("SignInLog", back_populates="registration", cascade="all, delete-orphan")


class SignInLog(Base):
    __tablename__ = "sign_in_logs"

    id = Column(Integer, primary_key=True, index=True)
    registration_id = Column(Integer, ForeignKey("registrations.id"), nullable=False, index=True)
    sign_in_time = Column(DateTime, default=datetime.utcnow, nullable=False)
    ip_address = Column(String(45))

    registration = relationship("Registration", back_populates="sign_in_logs")
