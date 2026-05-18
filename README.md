# ☀️ Surya Shakti Solar Monitor

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Android](https://img.shields.io/badge/Platform-Android-3DDC84.svg?style=flat&logo=android)](https://www.android.com/)
[![React](https://img.shields.io/badge/Platform-Web-61DAFB.svg?style=flat&logo=react)](https://reactjs.org/)

A professional-grade solar energy monitoring and optimization platform. **Surya Shakti** empowers users with real-time data visualization, AI-driven energy insights, and predictive analytics to maximize solar efficiency and financial savings.

---

## 📸 Screenshots

<p align="center">
  <img src="screenshots/home.png" width="30%" alt="Home Screen" />
  <img src="screenshots/reports.png" width="30%" alt="Reports Screen" />
  <img src="screenshots/ai_chat.png" width="30%" alt="AI Chat" />
</p>

<p align="center">
  <img src="screenshots/log.png" width="30%" alt="Manual Log" />
  <img src="screenshots/settings.png" width="30%" alt="Settings" />
</p>

---

## 🚀 Key Features

### 📊 Intelligent Dashboard
- **Real-time Monitoring**: Visualize current solar power generation vs. household consumption.
- **Historical Trends**: interactive charts for daily, weekly, and monthly energy production.
- **System Health**: Monitor inverter status and panel efficiency at a glance.

### 🤖 AI Energy Assistant (Powered by Google Gemini)
- **Smart Recommendations**: Receive personalized advice on when to use heavy appliances based on generation forecasts.
- **Troubleshooting**: Instant AI support for system maintenance and common solar issues.

### 💰 Financial & Environmental Impact
- **Savings Tracker**: Calculate real-time monetary savings based on local utility rates.
- **Carbon Footprint**: Visualize your environmental contribution through CO2 offset metrics and "trees planted" equivalents.

### ☁️ Predictive Weather Integration
- **Generation Forecasting**: Uses localized weather data to predict solar output for the next 48 hours.
- **Cloud Cover Alerts**: Stay informed about potential drops in production due to weather changes.

---

## 🛠 Tech Stack

### Mobile (Native Android)
- **UI Framework**: Jetpack Compose (Material 3)
- **Architecture**: MVVM (Model-View-ViewModel)
- **Local Database**: Room Persistence Library
- **Background Tasks**: Kotlin Coroutines & Flow
- **Bridge**: Capacitor for Hybrid Web-Native communication

### Web Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS / Framer Motion
- **State Management**: React Hooks & Context API

### Backend & Infrastructure
- **Authentication**: Firebase Auth (Google Sign-In)
- **Cloud Database**: Google Cloud Firestore
- **AI Integration**: Google Generative AI (Gemini Pro)

---

## 📋 Requirements

### Development Environment
- **Node.js**: v18.x or higher
- **Android Studio**: Ladybug (2024.2.1) or later
- **JDK**: Java 21
- **Gradle**: v8.x

### API Keys & Services
1. **Google Gemini API**: Required for the AI Chatbot features.
2. **Firebase Project**:
   - `google-services.json` for Android.
   - Firebase Config object for the Web frontend.
3. **OpenWeatherMap API**: (Optional/Required) for the weather widget data.

---

## ⚙️ Installation & Setup

### 1. Clone & Install
```bash
git clone https://github.com/mayura-akshay/surya-shakti-solar-monitor.git
cd surya-shakti-solar-monitor
npm install
```

### 2. Environment Configuration
**Web (.env):**
Copy `.env.example` to `.env` and add your keys:
```env
VITE_GEMINI_API_KEY=your_gemini_key_here
VITE_FIREBASE_API_KEY=your_firebase_key
# ... other firebase config
```

**Android (local.properties):**
Copy `android/local.properties.example` to `android/local.properties` and add your key:
```properties
GEMINI_API_KEY=your_gemini_key_here
```

### 3. Run the Project
- **Web Development**: `npm run dev`
- **Android Deployment**: 
  1. Open the `/android` folder in Android Studio.
  2. Sync Gradle.
  3. Click **Run** to deploy to an emulator or physical device.

---

## 📁 Project Structure

```text
├── android/                # Native Android Project (Jetpack Compose + Capacitor)
│   ├── app/                # Main Android application module
│   └── ...
├── src/                    # React Frontend Source
│   ├── components/         # Reusable UI components (Dashboard, Chatbot, etc.)
│   ├── hooks/              # Custom React hooks (ViewModel logic)
│   ├── lib/                # Third-party service initializations (Firebase)
│   └── types.ts            # TypeScript definitions
├── public/                 # Static assets
└── capacitor.config.ts     # Capacitor configuration
```

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 🤝 Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request
