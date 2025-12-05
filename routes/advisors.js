import express from 'express';
import Advisor from '../models/Advisor.js';

const router = express.Router();

// GET all advisors
router.get('/', async (req, res) => {
  try {
    const advisors = await Advisor.find().sort({ createdAt: -1 });
    res.json(advisors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single advisor
router.get('/:id', async (req, res) => {
  try {
    const advisor = await Advisor.findById(req.params.id);
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    res.json(advisor);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE advisor
router.post('/', async (req, res) => {
  try {
    const advisor = new Advisor(req.body);
    const savedAdvisor = await advisor.save();
    res.status(201).json(savedAdvisor);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// UPDATE advisor
router.put('/:id', async (req, res) => {
  try {
    const advisor = await Advisor.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    res.json(advisor);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE advisor
router.delete('/:id', async (req, res) => {
  try {
    const advisor = await Advisor.findByIdAndDelete(req.params.id);
    if (!advisor) {
      return res.status(404).json({ error: 'Advisor not found' });
    }
    res.json({ message: 'Advisor deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

