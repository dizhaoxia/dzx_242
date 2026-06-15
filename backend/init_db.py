import asyncio
import os
from dotenv import load_dotenv
from sqlalchemy import text
from app.database import engine, Base
from app.models import Event, Registration, SignInLog

load_dotenv()


async def init_database():
    DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///./event.db")
    print(f"使用数据库: {DATABASE_URL}")

    if DATABASE_URL.startswith("mysql"):
        db_name = DATABASE_URL.rsplit("/", 1)[-1]
        base_url = DATABASE_URL.rsplit("/", 1)[0] + "/"
        from sqlalchemy.ext.asyncio import create_async_engine
        temp_engine = create_async_engine(base_url, echo=True)
        async with temp_engine.begin() as conn:
            await conn.execute(text(f"CREATE DATABASE IF NOT EXISTS {db_name} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"))
        await temp_engine.dispose()

    print("正在创建数据表...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)

    print("数据库初始化完成！")
    print(f"已创建表: events, registrations, sign_in_logs")


if __name__ == "__main__":
    asyncio.run(init_database())
