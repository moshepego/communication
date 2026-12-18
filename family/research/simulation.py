"""Synthetic pipeline test only. Each virtual participant contributes one row."""
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
def experiment(seed,transfer):
    rng=np.random.default_rng(seed)
    skill=rng.uniform(.35,.94,1200)
    memory=rng.uniform(0,1,1200)
    seen=skill+(1-skill)*memory
    accuracy=rng.binomial(30,seen)/30
    seconds=np.exp(.8*(1-skill)+rng.normal(0,.25,len(skill)))
    cue=rng.binomial(15,1-skill)/15
    related=rng.binomial(12,skill)/12
    y=rng.binomial(20,skill if transfer else seen)/20
    X=np.column_stack([accuracy,seconds,cue,related])
    # reserve 300 entirely different participants
    models=[('מוכרות בלבד',accuracy),('מילים מאותה משפחה',related)]
    for name,features in [('מודל עם דיוק בלבד',X[:,:1]),('מודל משולב',X)]:
        model=RandomForestRegressor(random_state=seed,n_estimators=80,min_samples_leaf=20)
        model.fit(features[:900],y[:900])
        models.append((name,model.predict(features)))
    for name,pred in models:
        print(name,round(100*mean_absolute_error(y[900:],pred[900:]),1))
for transfer in [True,False]:
    print('הצלחה במילים חדשות תלויה ביכולת בלבד' if transfer else 'ביקורת שבה שיעור ההצלחה הצפוי זהה במילים חדשות ומוכרות')
    experiment(47,transfer)
