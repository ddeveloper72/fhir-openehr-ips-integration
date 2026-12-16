# FHIR-openEHR IPS Integration - Docker Image Setup

Run the FHIR-openEHR integration and its local openEHR database with Docker Compose.

## 📋 Prerequisites

- Docker Desktop installed ([Get Docker](https://www.docker.com/products/docker-desktop))
- Firely Server license (free trial available)

## 🚀 Quick Start (5 minutes)

### 1. Get Your Firely License

Visit [Firely Server Trial](https://fire.ly/firely-server-trial/) and download your `firely-license.json` file.

### 2. Clone the Repository

The Compose stack needs the repository's configuration, plugin, UI, mappings, and IPS template:

```bash
git clone https://github.com/ddeveloper72/fhir-openehr-ips-integration.git
cd fhir-openehr-ips-integration
```

### 3. Add Your License

Place your `firely-license.json` file in the `config` folder. Keep license files and environment files out of Git.

### 4. Start the Application

```bash
docker compose up -d
```

Docker downloads the required images and builds the UI. EHRbase initialization registers the IPS template automatically.

### 5. Access the Application

- **Web UI**: http://localhost:3000
- **FHIR API**: http://localhost:4080
- **EHRbase API**: http://localhost:8084/ehrbase/rest (local machine only)

Initial startup may take several minutes. Check `docker compose ps -a`; the `ehrbase-init` service should exit successfully after registering or finding the template.

The included credentials are for local development only. Do not use this configuration for real patient data or expose it to untrusted networks. Switching from a remote CDR does not migrate its data or existing patient EHR identifiers.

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

# Stop and remove all database volumes (permanently deletes data)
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
| **EHRbase** | 8084 (localhost only) | openEHR clinical data repository |
| **PostgreSQL** | Internal only | Persistent EHRbase database |
| **EHRbase initializer** | None | Registers the IPS template and exits |

MongoDB and PostgreSQL use separate named volumes. `docker compose down` preserves them; `docker compose down -v` deletes them.

## 🔧 Troubleshooting

### License Issues
If you see "402 Payment Required" errors:
1. Ensure `firely-license.json` is in the `config/` folder
2. Check license expiration date
3. Restart Firely container: `docker compose restart firely`

### Services Won't Start
1. Check Docker is running
2. Verify ports 3000, 4080, 8083, 8084, and 27017 are not in use
3. View logs: `docker compose logs`

### Bundle Upload Returns an Error
1. Check `docker compose ps -a` and confirm `ehrdb` is healthy and `ehrbase-init` exited with code 0.
2. Check `docker compose logs ehrbase ehrbase-init firely` for the failing service.
3. Confirm the selected patient was created for the local CDR; remote EHR identifiers are not automatically migrated.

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
