# Educational SMS Messenger

A comprehensive, full-stack application built for educational institutions to automate the process of sending student examination results directly to parents via Google Messages. The platform parses uploaded Excel data, formats personalized SMS messages, automatically dispatches them through a headless browser session, captures visual proof of delivery screenshots, and compiles a final Excel verification report.

## Features

- **Automated SMS Dispatch**: Sends messages seamlessly using a persisted Google Messages web session via Puppeteer.
- **Proof of Delivery**: Captures and saves screenshots of each successfully sent message.
- **Excel Processing**: Upload student marks via Excel; receive a final populated Excel report containing delivery statuses and embedded screenshots.
- **Real-time Monitoring**: Polling/WebSocket architecture allowing educators to view live progress of the SMS campaign.
- **Premium UI/UX**: Built with React and Tailwind CSS featuring a modern, glassmorphism design system.
- **Robust Error Handling**: Built-in retry mechanisms to handle network glitches or UI timeouts during automation.

## Tech Stack

- **Frontend**: React.js, Vite, Tailwind CSS, Axios
- **Backend**: Node.js, Express.js, Puppeteer, ExcelJS, Multer
- **Database**: MongoDB (Mongoose)

## Prerequisites

- Node.js (v16+)
- MongoDB instance (local or Atlas)
- Google Messages App on an Android phone (for scanning the authentication QR code)
- Windows OS with Google Chrome installed (required for the Puppeteer automation)

## Setup Instructions

### 1. Database Configuration
Ensure MongoDB is running locally on `mongodb://127.0.0.1:27017/edusms` or update the connection string in `backend/server.js`.

### 2. Backend Setup
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the backend server:
   ```bash
   npm run dev
   ```
   *The server will run on port 5000.*

### 3. Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   *The app will be accessible at http://localhost:5173.*

## Usage Guide

1. **Authentication**: Open the app in your browser and register a new account.
2. **Setup Automation**: The first time you launch a campaign, the backend will open an isolated Chrome window navigating to Google Messages Web. **You must scan the QR code with your phone within 60 seconds.** The session is persisted for future runs in the `google_messages_isolated_session` folder.
3. **New Campaign**: Navigate to **New Campaign**.
4. **Upload Data**: Enter the campaign metadata (Class, Year, etc.) and upload an Excel generated using the provided `Sample_Template.xlsx`.
5. **Monitor Progress**: Once submitted, you will be redirected to the processing page where you can monitor the live sending status.
6. **Download Report**: Go to the **Dashboard** to download the final executed Excel report containing the embedded screenshot confirmations.

### Important Notes
- Do not interact with the automated Chrome window while it is actively sending messages.
- Ensure your phone is connected to the internet during the broadcast to allow Google Messages Web to sync.
- The automation is configured specifically for Google Messages.

## License
MIT
