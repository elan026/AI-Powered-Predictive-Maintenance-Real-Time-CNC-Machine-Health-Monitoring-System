# Predictive Maintenance ML Inference Handoff


## Files
- `best_model.joblib`: Random Forest pipeline and threshold set to `0.30` for prototype alerting.
- `predict_failure.py`: reusable inference function.
- `requirements.txt`: inference dependencies. Keep scikit-learn at 1.7.2, the version used when the model artifact was serialized.


## Install
```bash
pip install -r requirements.txt
```

## Use
```python
from predict_failure import predict_failure

result = predict_failure({
    "Type": "M",
    "Air temperature [K]": 300.0,
    "Process temperature [K]": 310.0,
    "Rotational speed [rpm]": 1500,
    "Torque [Nm]": 40.0,
    "Tool wear [min]": 100,
})
print(result)
```


## Input contract
All six fields are required. Temperature inputs must be Kelvin (K); RPM is revolutions per minute; torque is Nm; tool wear is the dataset's tool-wear minutes feature. `Type` is `L`, `M`, or `H`.


## Output contract
- `failure_probability`: model score in [0, 1], not calibrated probability of real-world failure.
- `threshold`: 0.30.
- `prediction`: 1 means alert, 0 means normal.
- `status`: `FAILURE ALERT` or `NORMAL`.


## Important
This is a prototype trained on AI4I 2020 synthetic dataset records. It predicts from a single sensor snapshot; it does not estimate time-to-failure. API temperatures may be converted to Celsius for display, but convert/retain Kelvin before passing features to the model.
