from utils.model_service import ModelService


if __name__ == "__main__":
    service = ModelService()
    service.train()
    print("CyberShield model training complete.")
    print("Best model:", service.metrics[service.best_model]["algorithm"])
    for row in service.metrics.values():
        print(row)
