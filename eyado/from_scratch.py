"""A neural network from scratch, with NumPy alone. The page shows these lines and computes the same numbers."""
import numpy as np
from sklearn.datasets import load_digits

digits = load_digits()                               # 1,797 digits, written by hand
X, y = digits.data / 16, digits.target               # each one is 64 numbers
order = np.random.default_rng(1).permutation(len(X))
test, learn = order[:360], order[360:]               # 360 stay hidden until the test


# 1. The neuron
def neuron(x, w, b):
    z = x @ w + b                                    # multiply, then add it all up
    return 1 / (1 + np.exp(-z))                      # press it between 0 and 1


zero = y == 0
average = X[learn][zero[learn]].mean(0)              # every zero, laid on one pile
others = X[learn][~zero[learn]].mean(0)
w, b = np.rint(8 * (average - others)), -15
print("one neuron, mistakes:", ((neuron(X[test], w, b) > 0.5) != zero[test]).sum())

blind = np.random.default_rng(2).integers(-6, 4, 64)
print("random weights, zeros found:", (neuron(X[test][zero[test]], blind, b) > 0.5).sum())


# 2. The layer: ten neurons, one multiplication
W = np.stack([X[learn][y[learn] == d].mean(0) for d in range(10)], axis=1)
B = -(W**2).sum(0) / 2
scores = X[test] @ W + B                             # 360 digits, ten scores each
print("one layer, right:", (scores.argmax(1) == y[test]).sum())


# 3. Depth: fold, then cut
def network(x, A, a, B, b):
    hidden = np.maximum(0, x @ A + a)                # 16 folds
    return hidden, hidden @ B + b                    # ten scores


# 4. The mistake
def shares(scores):
    e = np.exp(scores - scores.max(1, keepdims=True))
    return e / e.sum(1, keepdims=True)               # ten shares of one


def mistake(scores, y):
    return -np.log(shares(scores)[np.arange(len(y)), y]).mean()


# 5. Learning
rng = np.random.default_rng(0)
A, a = rng.normal(0, 0.18, (64, 16)), np.zeros(16)
B, b = rng.normal(0, 0.18, (16, 10)), np.zeros(10)
print("before learning, mistake:", mistake(network(X[test], A, a, B, b)[1], y[test]).round(2))
for step in range(1500):
    pick = rng.choice(learn, 32)
    x = X[pick]
    hidden, scores = network(x, A, a, B, b)
    error = shares(scores)
    error[np.arange(32), y[pick]] -= 1               # what it said, minus the truth
    back = error @ B.T * (hidden > 0)                # the same way back, through the folds
    for weights, slope in ((B, hidden.T @ error), (b, error.sum(0)), (A, x.T @ back), (a, back.sum(0))):
        weights -= 0.3 * slope / 32                  # one small step downhill

scores = network(X[test], A, a, B, b)[1]
print("after learning, mistake:", mistake(scores, y[test]).round(2))
print("after learning, right:", (scores.argmax(1) == y[test]).sum())
