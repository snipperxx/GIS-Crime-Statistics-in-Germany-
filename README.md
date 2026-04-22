<img width="1346" height="579" alt="image" src="https://github.com/user-attachments/assets/05f34b3e-e6a0-4ff5-bcfe-f102b6afd87b" />

<img width="1295" height="576" alt="image" src="https://github.com/user-attachments/assets/35515a16-0202-424b-8dd0-53955b24daf3" />
<img width="1288" height="578" alt="image" src="https://github.com/user-attachments/assets/61a3ae67-b82f-426e-95c2-931b951aaaa4" />
<img width="1212" height="565" alt="image" src="https://github.com/user-attachments/assets/ca350a63-b2c2-4efe-8726-7b1cb3965a09" />
<img width="1009" height="590" alt="image" src="https://github.com/user-attachments/assets/6af03e7f-d749-4eb7-8afb-c2eb9fa99476" />
<img width="1303" height="577" alt="image" src="https://github.com/user-attachments/assets/37c77400-cb9b-4f11-a59d-9de5a586dcb6" />
<img width="1302" height="574" alt="image" src="https://github.com/user-attachments/assets/71217a4a-2331-4345-aa52-46bf3c5a92d1" />
<img width="1289" height="583" alt="image" src="https://github.com/user-attachments/assets/64993eec-cb5b-4704-866c-a6c9162b7d3b" />
<img width="1291" height="575" alt="image" src="https://github.com/user-attachments/assets/83dc1357-36d8-4448-a2aa-f561f8419c60" />
<img width="1169" height="582" alt="image" src="https://github.com/user-attachments/assets/cef1c6e9-79e6-419b-aafc-b53575675c8f" />
<img width="1345" height="458" alt="image" src="https://github.com/user-attachments/assets/ed1b16c9-8380-49ad-bd7d-59793318923e" />
<img width="1517" height="594" alt="image" src="https://github.com/user-attachments/assets/da09d5c4-2e14-4cca-a51c-b1b213dc00ab" />
<img width="1455" height="585" alt="image" src="https://github.com/user-attachments/assets/ad0c13b0-a3f1-48b1-956f-dc6f0f5e7fb9" />
<img width="1427" height="457" alt="image" src="https://github.com/user-attachments/assets/d30d3f9d-2105-4114-80f8-0a79ed7e2fa7" />
<img width="1349" height="567" alt="image" src="https://github.com/user-attachments/assets/b2e4b270-137b-40a9-b565-059ed4c4ecef" />
<img width="1008" height="564" alt="image" src="https://github.com/user-attachments/assets/5b3f4d34-b83e-4cec-8ab0-c56b6e70f78e" />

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
