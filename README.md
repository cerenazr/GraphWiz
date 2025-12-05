# GraphWiz - AI-Powered Visualization Assistant

GraphWiz is a React-based application that automatically suggests appropriate data visualization types based on user-uploaded datasets (CSV, JSON). It uses a rule-based engine inspired by NotebookLLM analysis to recommend charts like Bar Charts, Line Charts, Scatter Plots, etc.

## Features

- **Data Upload**: Support for CSV and JSON files.
- **Automatic Type Detection**: Detects Numeric, Categorical, and Date columns.
- **Smart Suggestions**: Recommends charts based on data structure (e.g., 1 Numeric + 1 Date -> Line Chart).
- **Interactive Charts**: Visualizes data using Recharts.
- **Image Analyzer**: Upload a chart image to detect its type and apply it to your data (Mock implementation).

## Tech Stack

- React (Vite)
- TailwindCSS
- Recharts
- PapaParse
- React Dropzone
- Lucide React

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:5173](http://localhost:5173) in your browser.

## Project Structure

- `src/components`: UI Components (UploadPanel, ChartDisplay, etc.)
- `src/utils`: Logic for Type Detection and Chart Suggestions.
- `src/App.jsx`: Main application controller.
