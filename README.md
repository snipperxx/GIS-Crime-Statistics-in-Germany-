# Geographic Information Systems

tart the project by running ` docker-compose up --build` in root directory 

You may experience a delay in the backend startup until the database initialization is complete, as data import is included in this process. To minimize this delay, adjust the value of the key `services.database.healthcheck.timeout` in `docker-compose.yaml`. A manual data import is no longer necessary unless desired.