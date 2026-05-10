import pandas as pd, numpy as np, re, string, warnings
warnings.filterwarnings('ignore')
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.naive_bayes import MultinomialNB
from sklearn.calibration import CalibratedClassifierCV
from sklearn.model_selection import train_test_split
from sklearn.metrics import f1_score, accuracy_score, classification_report

STOPWORDS = {
    "i","me","my","we","our","you","your","he","him","his","she","her","it","its",
    "they","them","their","what","which","who","this","that","these","those","am",
    "is","are","was","were","be","been","being","have","has","had","do","does","did",
    "a","an","the","and","but","if","or","as","of","at","by","for","with","in","out",
    "on","off","to","from","up","so","than","too","very","s","t","can","will","just",
    "don","now","d","ll","m","re","ve","y","rt","not","no",
}

def clean_text(text):
    if not isinstance(text, str): return ''