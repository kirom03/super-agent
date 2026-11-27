#!/usr/bin/env python
# Importing necessary libraries
import flask
from flask import Flask, request, jsonify
# Creating a Flask app
app = Flask(__name__)

# Define a route for the web jammer
@app.route('/web', methods=['GET', 'POST'])
def web_route():
    if request.method == 'POST':
        # Get the data from the POST request
        data = request.get_json()
        # Process the data and return a response
        response = {'message': 'Web jammer activated!'}
        return jsonify(response)
    else:
        # Return a default message for GET requests
        return 'Welcome to the web jammer!'

# Run the Flask app
if __name__ == '__main__':
    app.run(host='0.0.0.0', port=8080, debug=True)