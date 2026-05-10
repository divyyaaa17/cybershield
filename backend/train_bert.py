from pathlib import Path

import numpy as np
import torch
from sklearn.model_selection import train_test_split
from torch.utils.data import Dataset
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    Trainer,
    TrainingArguments,
)

from utils.model_service import ModelService


class ToxicDataset(Dataset):
    def __init__(self, texts, labels, tokenizer, max_length=128):
        self.encodings = tokenizer(list(texts), truncation=True, padding=True, max_length=max_length)
        self.labels = list(labels)

    def __getitem__(self, index):
        item = {key: torch.tensor(value[index]) for key, value in self.encodings.items()}
        item["labels"] = torch.tensor(self.labels[index], dtype=torch.long)
        return item

    def __len__(self):
        return len(self.labels)


def main():
    service = ModelService()
    df = service._load_dataset()
    sample_size = min(len(df), 6000)
    df = df.sample(sample_size, random_state=42)

    x_train, x_test, y_train, y_test = train_test_split(
        df["text"].to_numpy(),
        df["label"].to_numpy(),
        test_size=0.2,
        random_state=42,
        stratify=df["label"].to_numpy(),
    )

    model_name = "bert-base-uncased"
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSequenceClassification.from_pretrained(model_name, num_labels=2)
    train_data = ToxicDataset(x_train, y_train, tokenizer)
    test_data = ToxicDataset(x_test, y_test, tokenizer)

    output_dir = Path(__file__).resolve().parent / "models" / "bert-toxic"
    args = TrainingArguments(
        output_dir=str(output_dir),
        num_train_epochs=1,
        per_device_train_batch_size=8,
        per_device_eval_batch_size=8,
        evaluation_strategy="epoch",
        save_strategy="epoch",
        logging_steps=50,
    )

    trainer = Trainer(model=model, args=args, train_dataset=train_data, eval_dataset=test_data)
    trainer.train()
    trainer.save_model(str(output_dir))
    tokenizer.save_pretrained(str(output_dir))
    print("BERT fine-tuning complete:", output_dir)


if __name__ == "__main__":
    main()
