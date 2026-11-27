#!/usr/bin/env python
# Importing necessary libraries
import os
from flask import Flask, request, jsonify, send_from_directory

# Creating a Flask app
app = Flask(__name__, static_folder='.', static_url_path='')

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

# Define a route for the web jammer
@app.route('/jammer', methods=['GET', 'POST'])
def jammer_route():
    if request.method == 'POST':
        # Get the data from the POST request
        data = request.get_json()
        # Process the data and return a response
        response = {'message': 'Jammer activated!'}
        return jsonify(response)
    else:
        # Return a default message for GET requests
        return 'Welcome to the web jammer!'

# Run the Flask app
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8000, debug=True)
