#!/bin/bash
# Run the Flask backend server
# Make sure you have activated your virtual environment before running this

cd "$(dirname "$0")"

echo "Starting Flask backend server..."
echo "Loading environment variables from .env.local..."

export $(cat .env.local | xargs)

python3 api.py
