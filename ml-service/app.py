from fastapi import FastAPI
from pydantic import BaseModel
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI()

# Load ML model
model = SentenceTransformer("all-MiniLM-L6-v2")

# Example existing issues
issues_db = [
    {"id": "1", "title": "Login page crash", "description": "App crashes on login"},
    {"id": "2", "title": "Payment not working", "description": "Checkout payment fails"},
    {"id": "3", "title": "Dashboard slow", "description": "Dashboard loading slowly"}
]

class IssueRequest(BaseModel):
    title: str
    description: str

@app.post("/duplicate-check")
def detect_duplicate(issue: IssueRequest):

    new_text = issue.title + " " + issue.description

    texts = [i["title"] + " " + i["description"] for i in issues_db]

    embeddings = model.encode(texts + [new_text])

    new_embedding = embeddings[-1]
    old_embeddings = embeddings[:-1]

    similarities = cosine_similarity([new_embedding], old_embeddings)[0]

    results = []

    for i, score in enumerate(similarities):
        if score > 0.6:
            results.append({
                "issueId": issues_db[i]["id"],
                "title": issues_db[i]["title"],
                "similarity": float(score)
            })

    return {"duplicates": results}