from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # 代码只用到了这个
    database_url: str = "postgresql://student:password@database:5432/geographic-information-systems"

    class Config:
        env_file = ".env"
        # 👇 加上这一行！告诉它忽略多余的变量 (POSTGRES_USER 等)
        extra = "ignore"

settings = Settings()