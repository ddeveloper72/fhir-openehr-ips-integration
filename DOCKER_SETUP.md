# FHIR-openEHR IPS Integration - Docker Image Setup

Run the FHIR-openEHR integration with web UI **without cloning the repository!**

## 📋 Prerequisites

- Docker Desktop installed ([Get Docker](https://www.docker.com/products/docker-desktop))
- Firely Server license (free trial available)

## 🚀 Quick Start (5 minutes)

### 1. Get Your Firely License

Visit [Firely Server Trial](https://fire.ly/firely-server-trial/) and download your `firely-license.json` file.

### 2. Download Setup Files

Create a new folder and download these two files:

```powershell
# Create project folder
mkdir fhir-openehr-integration
cd fhir-openehr-integration

# Download docker-compose file
Invoke-WebRequest -Uri "https://raw.githubusercontent.com/ddeveloper72/fhir-openehr-ips-integration/main/docker-compose.simple.yml" -OutFile "docker-compose.yml"

# Create config folder
mkdir config
```

### 3. Add Your License

Place your `firely-license.json` file in the `config` folder:

```
fhir-openehr-integration/
├── docker-compose.yml
└── config/
    └── firely-license.json
```

### 4. Start the Application

```bash
docker compose up -d
```

Docker will automatically download all required images (~2GB total).

### 5. Access the Application

- **Web UI**: http://localhost:3000
- **FHIR API**: http://localhost:4080

🎉 **You're done!** The UI will be ready in about 5-7 minutes (Firely Server loads conformance resources on first startup).

## 📱 What You Can Do

### Create Patients
1. Navigate to **Patients** → **New Patient**
2. Fill in patient details
3. Submit to create a FHIR Patient resource

### Upload IPS Bundles
1. Go to **Upload Bundle**
2. Select a pre-loaded example or upload your own JSON file
3. Preview and submit the bundle

### View Patient Summaries
1. Search for a patient
2. Click **View Summary**
3. See structured IPS sections:
   - Allergies & Intolerances
   - Problem List / Conditions
   - Medication List
   - Medical Devices

## 🛠️ Useful Commands

```bash
# View logs
docker compose logs -f

# Stop application
docker compose down

# Stop and remove all data
docker compose down -v

# Update to latest version
docker compose pull
docker compose up -d

# Check service health
docker compose ps
```

## 📊 Services Included

| Service | Port | Purpose |
|---------|------|---------|
| **Web UI** | 3000 | User interface (Astro + React) |
| **Firely Server** | 4080 | FHIR API with openFHIR plugin |
| **MongoDB** | 27017 | Database backend |
| **openFHIR** | 8083 | FHIR-to-openEHR mapping engine |

## 🔧 Troubleshooting

### License Issues
If you see "402 Payment Required" errors:
1. Ensure `firely-license.json` is in the `config/` folder
2. Check license expiration date
3. Restart Firely container: `docker compose restart firely`

### Services Won't Start
1. Check Docker is running
2. Verify ports 3000, 4080, 8083, 27017 are not in use
3. View logs: `docker compose logs`

### Slow Initial Startup
This is normal! Firely Server loads FHIR conformance resources on first startup (5-7 minutes). Watch the logs:
```bash
docker compose logs -f firely
```

## 📚 Documentation

- [Full Documentation](https://github.com/ddeveloper72/fhir-openehr-ips-integration)
- [IPS Implementation Guide](https://hl7.org/fhir/uv/ips/)
- [Firely Server Docs](https://docs.fire.ly/projects/Firely-Server/)

## 🐛 Issues or Questions?

- Create an issue: https://github.com/ddeveloper72/fhir-openehr-ips-integration/issues
- Check the FAQ: https://github.com/ddeveloper72/fhir-openehr-ips-integration/wiki

## 📜 License

Apache License 2.0 - see [LICENSE](https://github.com/ddeveloper72/fhir-openehr-ips-integration/blob/main/LICENSE)

Original work by [openFHIR Contributors](https://github.com/openFHIR/converge-and-collaborate-dublin-hackaton)  
Enhanced by [Duncan Corder](https://github.com/ddeveloper72)
