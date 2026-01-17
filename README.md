# Geographic Information Systems
If encounter "d3 not found" error, try running docker-compose down -v  then docker-compose up --build
Welcome to your project template! You can start the project by running `docker compose up` in the project's root directory in your terminal.

You may experience a delay in the backend startup until the database initialization is complete, as data import is included in this process. To minimize this delay, adjust the value of the key `services.database.healthcheck.timeout` in `docker-compose.yaml`. A manual data import is no longer necessary unless desired.