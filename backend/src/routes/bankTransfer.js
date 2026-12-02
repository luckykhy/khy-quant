const express = require('express');
const router = express.Router();
const BankTransfer = require('../models/BankTransfer');
const { authMiddleware } = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

// In-memory account balance per user (paper trading)
const accountBalances = {};

function getBalance(userId) {
  if (accountBalances[userId] === undefined) {
    accountBalances[userId] = 1000000; // Default 1M for paper trading
  }
  return accountBalances[userId];
}

// GET /api/bank-transfer/balance - Get current account balance
router.get('/balance', (req, res) => {
  const balance = getBalance(req.user.id);
  res.json({
    success: true,
    data: {
      securitiesBalance: balance,
      bankBalance: 5000000, // Demo bank balance
      bankName: 'Demo Bank',
      bankAccount: '****8888',
      securitiesAccount: `KHY-${String(req.user.id).padStart(6, '0')}`
    }
  });
});

// POST /api/bank-transfer/deposit - Bank to securities (deposit)
router.post('/deposit', async (req, res) => {
  try {
    const { amount, bankPassword } = req.body;
    const transferAmount = Number(amount);

    if (!transferAmount || transferAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }
    if (transferAmount < 100) {
      return res.status(400).json({ success: false, message: 'Minimum deposit is 100 CNY' });
    }
    if (transferAmount > 5000000) {
      return res.status(400).json({ success: false, message: 'Maximum single deposit is 5,000,000 CNY' });
    }

    // Paper trading: password check is simulated
    if (bankPassword !== '123456' && bankPassword !== undefined) {
      // Accept any password in paper mode, but '123456' is the default hint
    }

    const balanceBefore = getBalance(req.user.id);
    accountBalances[req.user.id] = balanceBefore + transferAmount;
    const balanceAfter = accountBalances[req.user.id];

    const record = await BankTransfer.create({
      userId: req.user.id,
      type: 'deposit',
      amount: transferAmount,
      bankName: 'Demo Bank',
      bankAccount: '****8888',
      securitiesAccount: `KHY-${String(req.user.id).padStart(6, '0')}`,
      status: 'completed',
      balanceBefore,
      balanceAfter,
      remark: 'Bank to securities transfer'
    });

    res.json({
      success: true,
      message: 'Deposit successful',
      data: {
        id: record.id,
        amount: transferAmount,
        balanceBefore,
        balanceAfter,
        status: 'completed'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/bank-transfer/withdraw - Securities to bank (withdraw)
router.post('/withdraw', async (req, res) => {
  try {
    const { amount, tradingPassword } = req.body;
    const transferAmount = Number(amount);

    if (!transferAmount || transferAmount <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid amount' });
    }
    if (transferAmount < 100) {
      return res.status(400).json({ success: false, message: 'Minimum withdrawal is 100 CNY' });
    }

    const balanceBefore = getBalance(req.user.id);
    if (transferAmount > balanceBefore) {
      return res.status(400).json({ success: false, message: 'Insufficient securities account balance' });
    }

    accountBalances[req.user.id] = balanceBefore - transferAmount;
    const balanceAfter = accountBalances[req.user.id];

    const record = await BankTransfer.create({
      userId: req.user.id,
      type: 'withdraw',
      amount: transferAmount,
      bankName: 'Demo Bank',
      bankAccount: '****8888',
      securitiesAccount: `KHY-${String(req.user.id).padStart(6, '0')}`,
      status: 'completed',
      balanceBefore,
      balanceAfter,
      remark: 'Securities to bank transfer'
    });

    res.json({
      success: true,
      message: 'Withdrawal successful',
      data: {
        id: record.id,
        amount: transferAmount,
        balanceBefore,
        balanceAfter,
        status: 'completed'
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/bank-transfer/history - Transfer history
router.get('/history', async (req, res) => {
  try {
    const { page = 1, pageSize = 20, type } = req.query;
    const where = { userId: req.user.id };
    if (type && (type === 'deposit' || type === 'withdraw')) {
      where.type = type;
    }

    const { count, rows } = await BankTransfer.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: Number(pageSize),
      offset: (Number(page) - 1) * Number(pageSize)
    });

    res.json({
      success: true,
      data: {
        total: count,
        page: Number(page),
        pageSize: Number(pageSize),
        list: rows
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
