import os
import PyPDF2
import docx

class DocumentParser:
    @staticmethod
    def extract_text(file_path: str) -> str:
        """
        Detect file type by extension and extract text content.
        """
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")
        
        _, ext = os.path.splitext(file_path.lower())
        
        if ext == '.pdf':
            return DocumentParser._parse_pdf(file_path)
        elif ext == '.docx':
            return DocumentParser._parse_docx(file_path)
        elif ext in ('.txt', '.md', '.json'):
            return DocumentParser._parse_txt(file_path)
        else:
            raise ValueError(f"Unsupported file format: {ext}. Only PDF, DOCX, and TXT are supported.")

    @staticmethod
    def _parse_pdf(file_path: str) -> str:
        text = []
        try:
            with open(file_path, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                for page_num in range(len(reader.pages)):
                    page = reader.pages[page_num]
                    page_text = page.extract_text()
                    if page_text:
                        text.append(page_text)
            parsed_text = "\n".join(text).strip()
            if not parsed_text:
                raise ValueError("PDF file appears to be empty or contains scanned images only (no extractable text).")
            return parsed_text
        except Exception as e:
            raise RuntimeError(f"Error parsing PDF: {str(e)}")

    @staticmethod
    def _parse_docx(file_path: str) -> str:
        try:
            doc = docx.Document(file_path)
            text = [paragraph.text for paragraph in doc.paragraphs]
            parsed_text = "\n".join(text).strip()
            if not parsed_text:
                raise ValueError("DOCX file appears to be empty.")
            return parsed_text
        except Exception as e:
            raise RuntimeError(f"Error parsing DOCX: {str(e)}")

    @staticmethod
    def _parse_txt(file_path: str) -> str:
        try:
            # Try UTF-8 first, fallback to latin-1
            encodings = ['utf-8', 'latin-1', 'cp1252']
            for encoding in encodings:
                try:
                    with open(file_path, 'r', encoding=encoding) as f:
                        parsed_text = f.read().strip()
                        return parsed_text
                except UnicodeDecodeError:
                    continue
            raise UnicodeDecodeError("Failed to decode text file with standard encodings.")
        except Exception as e:
            raise RuntimeError(f"Error parsing TXT: {str(e)}")
