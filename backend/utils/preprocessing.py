import re, string

STOPWORDS = {
    "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your", "yours", "yourself", "yourselves",
    "he", "him", "his", "himself", "she", "her", "hers", "herself", "it", "its", "itself", "they", "them",
    "their", "theirs", "themselves", "what", "which", "who", "whom", "this", "that", "these", "those", "am",
    "is", "are", "was", "were", "be", "been", "being", "have", "has", "had", "having", "do", "does", "did",
    "doing", "a", "an", "the", "and", "but", "if", "or", "because", "as", "until", "while", "of", "at", "by",
    "for", "with", "about", "against", "between", "into", "through", "during", "before", "after", "above", "below",
    "to", "from", "up", "down", "in", "out", "on", "off", "over", "under", "again", "further", "then", "once",
    "here", "there", "when", "where", "why", "how", "all", "both", "each", "few", "more", "most", "other",
    "some", "such", "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very", "can", "will", "just"
}

def lemmatize_token(t: str) -> str:
    for end, rep in [("ies", "y"), ("ing", ""), ("ed", ""), ("s", "")]:
        if t.endswith(end) and len(t) > (4 if end in ("ies", "ing") else 3):
            return t[:-len(end)] + rep
    return t

def clean_text(text: str) -> str:
    if not isinstance(text, str): return ""
    text = re.sub(r"http\S+|www\S+|@\w+|&\w+;|&#\d+;", " ", text.lower())
    text = re.sub(r"#(\w+)", r" \1 ", text).translate(str.maketrans("", "", string.punctuation))
    text = re.sub(r"\d+", " ", text)
    return " ".join(lemmatize_token(t) for t in text.split() if t not in STOPWORDS and len(t) > 1)
