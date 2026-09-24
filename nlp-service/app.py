from flask import Flask, request, jsonify
from flask_cors import CORS
import fitz

app = Flask(__name__)
CORS(app)


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "success": True,
        "message": "SkillBridge NLP service is running"
    })


@app.route("/extract-text", methods=["POST"])
def extract_text():
    try:
        if "file" not in request.files:
            return jsonify({
                "success": False,
                "error": "No PDF file received"
            }), 400

        file = request.files["file"]

        if not file.filename:
            return jsonify({
                "success": False,
                "error": "No file selected"
            }), 400

        if not file.filename.lower().endswith(".pdf"):
            return jsonify({
                "success": False,
                "error": "Only PDF files are supported"
            }), 400

        pdf_bytes = file.read()

        if not pdf_bytes:
            return jsonify({
                "success": False,
                "error": "PDF file is empty"
            }), 400

        document = fitz.open(
            stream=pdf_bytes,
            filetype="pdf"
        )

        pages = []

        for page in document:
            text = page.get_text("text")

            if text:
                pages.append(text)

        document.close()

        extracted_text = "\n".join(pages).strip()

        if not extracted_text:
            return jsonify({
                "success": False,
                "error": (
                    "No text could be extracted from this PDF. "
                    "The PDF may be scanned or image-based."
                )
            }), 400

        return jsonify({
            "success": True,
            "text": extracted_text,
            "length": len(extracted_text)
        })

    except Exception as error:
        print("PDF extraction error:", error)

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )