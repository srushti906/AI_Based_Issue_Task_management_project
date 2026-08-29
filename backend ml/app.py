from flask import Flask, request, jsonify
import joblib

app = Flask(__name__)
model = joblib.load("model.pkl")
vectorizer = joblib.load("vectorizer.pkl")

@app.route("/predict", methods=["POST"])
def predict():
    data = request.json
    text = data["title"] + " " + data["description"]
    vec = vectorizer.transform([text])
    prediction = model.predict(vec)[0]
    return jsonify({"priority": prediction})

app.run(port=8000)
