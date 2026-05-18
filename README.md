# Surya Shakti Solar Monitor

A comprehensive solar energy monitoring application built with Capacitor and Jetpack Compose. Features real-time dashboards, energy savings analytics, and AI-powered weather forecasting.

## 🚀 Features

- **Real-time Dashboard**: Monitor your solar energy generation and consumption.
- **Energy Savings Analytics**: Track your financial savings and environmental impact.
- **AI-Powered Assistance**: Integrated with Google Gemini for intelligent energy optimization advice.
- **Weather Integration**: Get weather-based generation forecasts.
- **Cross-Platform**: Built with Capacitor to run on Web and Android.

## 🛠 Tech Stack

- **Frontend**: React, TypeScript, Vite, Tailwind CSS
- **Mobile**: Jetpack Compose (Native Android Components), Capacitor
- **Backend/Database**: Firebase (Firestore, Auth), Room (Local Storage)
- **AI**: Google Gemini API

## 🏁 Getting Started

### Prerequisites

- Node.js (v18+)
- Android Studio (for mobile development)
- Java 21

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/surya-shakti-solar-monitor.git
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   - Create a `.env` file in the root and add your `VITE_GEMINI_API_KEY`.
   - Add your `GEMINI_API_KEY` to `android/local.properties`.

### Running the Web App

```bash
npm run dev
```

### Running the Android App

1. Sync the project with Gradle in Android Studio.
2. Run the `app` module on your device or emulator.
