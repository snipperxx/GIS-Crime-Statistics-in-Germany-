# Geographic Information Systems

#### Run Project

To start the project, running 

```
docker compose up --build
```

 in the project's root directory 

#### Error fixing

If encounter "d3 not found" error, try

```
docker-compose down -v
```

then

```
docker-compose up --build
```

#### Delay(don't know this part, someone fix this part)

You may experience a delay in the backend startup until the database initialization is complete, as data import is included in this process. To minimize this delay, adjust the value of the key `services.database.healthcheck.timeout` in `docker-compose.yaml`. A manual data import is no longer necessary unless desired.

#### Tree structure

Now have a tree structured crime, see

```
frontend/src/crimeTree.ts
```

Also can change the structure base on the file.
