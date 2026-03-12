<div align="center">
  <img src="https://img.shields.io/badge/.NET-5C2D91?style=for-the-badge&logo=.net&logoColor=white" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" />
  <img src="https://img.shields.io/badge/Docker-2CA5E0?style=for-the-badge&logo=docker&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white" />
  
  <h1>🌌 OrbitPulse / UzayAnalizi</h1>
  <p><strong>A Comprehensive Space Data, Astrobiology & NASA Integration Platform</strong></p>
</div>

---

## 🚀 About OrbitPulse

OrbitPulse (UzayAnalizi) is an advanced full-stack platform designed to aggregate, analyze, and visualize deep-space data from multiple NASA APIs. It provides an intuitive, futuristic "Digital Twin" interface for astrobiological analysis, space weather monitoring (DONKI), and live telemetry via SignalR.

Built as a Hackathon/Showcase project, it aims to demonstrate the capability to seamlessly marry complex back-end architectures with stunning, sci-fi-inspired real-time frontends.

![OrbitPulse Demo Placeholder](https://via.placeholder.com/1200x600?text=OrbitPulse+Screenshot+Placeholder)

---

## ✨ Features

- **🌐 Real-Time Telemetry (SignalR)**: Live streaming of simulated astronaut biometric data combined with space radiation metrics.
- **⚕️ Digital Twin Dashboard**: A dynamic visual representation of an astronaut's core health metrics, switching automatically into "Red Alert" during severe simulated radiation storms.
- **🛰️ NASA Open APIs Integration**: Connects to DONKI (Space Weather), EPIC (Earth Images), Mars Rover Photos, and NEO (Near Earth Objects).
- **🤖 AI Hypothesis Generator**: Leverages the Gemini AI API to generate scientific hypotheses based on Exoplanet data (e.g., TRAPPIST-1e).
- **📊 Astrobiology Modules**: Interactive UI modules tracking everything from bio-signatures to extremophile analysis.
- **🐳 Production-Ready Dockerization**: Multi-stage Docker builds orchestrating a `.NET 8` Backend, `React/Vite` Frontend via `Nginx`, `PostgreSQL`, and `Redis`.

---

## 🏗️ Architecture

```mermaid
graph TD;
    A[React/Vite Frontend] <-->|HTTP / SignalR| B[.NET 8 API Gateway];
    B <-->|EF Core| C[(PostgreSQL)];
    B <-->|Cache| D[(Redis)];
    B -->|Fetch| E[NASA APIs];
    B -->|AI Generation| F[Google Gemini];
```

---

## 🛠️ Quick Start (Docker Compose)

The easiest way to get OrbitPulse running is utilizing the included `docker-compose.yml` file.

### Prerequisites
- Docker & Docker Compose
- API Keys from [NASA](https://api.nasa.gov/) and [Google AI Studio (Gemini)](https://aistudio.google.com/)

### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/your-username/uzayanalizi.git
   cd uzayanalizi
   ```

2. **Setup Environment Variables:**
   Copy the example `.env` file and fill in your keys.
   ```bash
   cp .env.example .env
   ```
   *Edit `.env` to include your `NASA_API_KEY` and `GEMINI_API_KEY`.*

3. **Build and Run:**
   ```bash
   docker-compose up -d --build
   ```

4. **Access the application:**
   - Frontend: `http://localhost`
   - Backend API/Swagger (For testing): `http://localhost:5050/swagger`

---

## 💻 Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS (v4), Recharts, Lucide React
- **Backend**: C# .NET 8, ASP.NET Core Web API, Entity Framework Core, SignalR, Polly (Resilience)
- **Database / Cache**: PostgreSQL 16 (Alpine), Redis 7 (Alpine)
- **Infrastructure**: Nginx, Docker

---

## 🤝 Contributing
Contributions, issues, and feature requests are welcome!

## 📜 License
This project is licensed under the MIT License - see the LICENSE file for details.
