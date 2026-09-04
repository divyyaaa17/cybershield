import pandas as pd
import numpy as np
import re
import string
import warnings
from pathlib import Path


warnings.filterwarnings('ignore')

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.naive_bayes import MultinomialNB
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split

STOPWORDS = {
    "i","me","my","we","our","you","your","he","him","his","she","her","it","its",
    "they","them","their","what","which","who","this","that","these","those","am",
    "is","are","was","were","be","been","being","have","has","had","do","does","did",
    "a","an","the","and","but","if","or","as","of","at","by","for","with","in","out",
    "on","off","to","from","up","so","than","too","very","s","t","can","will","just",
    "don","now","d","ll","m","re","ve","y","not","no",
}

def clean_text(text):
    if not isinstance(text, str):
        return ''

    text = text.lower()
    text = re.sub(r'http\S+|www\S+', ' ', text)
    text = re.sub(r'@\w+', ' ', text)
    text = re.sub(r'#(\w+)', r' \1 ', text)
    text = re.sub(r'&amp;|&lt;|&gt;|&quot;|&#\d+;', ' ', text)
    text = re.sub(r'\brt\b', ' ', text)

    text = text.translate(str.maketrans('', '', string.punctuation))
    text = re.sub(r'\d+', ' ', text)

    tokens = [t for t in text.split() if t not in STOPWORDS and len(t) > 1]

    return ' '.join(tokens).strip()


# ✅ CHANGE THIS PATH
df = pd.read_csv(Path(__file__).resolve().parents[1] / "dataset" / "labeled_data.csv")

df['label'] = df['class'].apply(lambda c: 1 if int(c) in [0, 1] else 0)

df['clean'] = df['tweet'].apply(clean_text)

df = df[df['clean'].str.strip() != ''].reset_index(drop=True)
df = df.sample(min(len(df), 2000), random_state=42).reset_index(drop=True)


X_train, X_test, y_train, y_test = train_test_split(
    df['clean'].values,
    df['label'].values,
    test_size=0.2,
    random_state=42,
    stratify=df['label']
)

tfidf = TfidfVectorizer(
    max_features=25000,
    ngram_range=(1, 2),
    sublinear_tf=True,
    min_df=2
)

X_tr = tfidf.fit_transform(X_train)

models = {}

for name, clf in [
    (
        'lr',
        LogisticRegression(
            max_iter=1000,
            C=1.0,
            random_state=42,
            class_weight='balanced'
        )
    ),

    (
        'svm',
        CalibratedClassifierCV(
            LinearSVC(
                max_iter=3000,
                C=1.0,
                random_state=42,
                class_weight='balanced'
            ),
            cv=3
        )
    ),

    (
        'nb',
        MultinomialNB(alpha=0.1)
    ),
]:

    clf.fit(X_tr, y_train)
    models[name] = clf


borderline = [
    "I don't agree with your opinion",
    "Your post is kind of annoying",
    "That's a bad idea tbh",
    "You really should think before posting",
    "I hate this type of content",
    "Kill yourself garbage",
    "Love your work!"
]

print("\nRaw ensemble scores:\n")

for t in borderline:

    c = clean_text(t)

    vec = tfidf.transform([c])

    probs = [
        models[k].predict_proba(vec)[0][1]
        for k in ['lr', 'svm', 'nb']
    ]

    ens = float(np.mean(probs))

    print(f"{ens:.3f}  |  {t}")