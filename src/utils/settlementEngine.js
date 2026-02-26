export const calculateSettlements = (expenses, users) => {
  const balance = {};

  users.forEach((u) => (balance[u.toString()] = 0));

  expenses.forEach((exp) => {
    const payer = exp.paidBy.toString();

    if (balance[payer] === undefined) balance[payer] = 0;
    balance[payer] += exp.amount;

    exp.splitBetween.forEach((s) => {
      const userId = s.user.toString();
      if (balance[userId] === undefined) balance[userId] = 0;
      balance[userId] -= s.share;
    });
  });

  const debtors = [];
  const creditors = [];
  const EPSILON = 0.01;

  Object.keys(balance).forEach((user) => {
    if (balance[user] < -EPSILON)
      debtors.push({ user, amount: -balance[user] });
    else if (balance[user] > EPSILON)
      creditors.push({ user, amount: balance[user] });
  });

  const settlements = [];

  let i = 0,
    j = 0;

  while (i < debtors.length && j < creditors.length) {
    const min = Math.min(debtors[i].amount, creditors[j].amount);

    settlements.push({
      from: debtors[i].user,
      to: creditors[j].user,
      amount: Number(min.toFixed(2)),
    });

    debtors[i].amount -= min;
    creditors[j].amount -= min;

    if (debtors[i].amount < EPSILON) i++;
    if (creditors[j].amount < EPSILON) j++;
  }

  return settlements;
};