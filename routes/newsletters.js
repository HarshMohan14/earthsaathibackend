import express from 'express';
import Newsletter from '../models/Newsletter.js';
import { sendNewsletterToAllSubscribers } from '../services/emailService.js';

const router = express.Router();

// GET all newsletters
router.get('/', async (req, res) => {
  try {
    const newsletters = await Newsletter.find().sort({ createdAt: -1 });
    res.json(newsletters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single newsletter
router.get('/:id', async (req, res) => {
  try {
    const newsletter = await Newsletter.findById(req.params.id);
    if (!newsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }
    res.json(newsletter);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET published newsletters only
router.get('/published/all', async (req, res) => {
  try {
    const newsletters = await Newsletter.find({ status: 'published' })
      .sort({ publishDate: -1 });
    res.json(newsletters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE newsletter
router.post('/', async (req, res) => {
  try {
    const newsletter = new Newsletter(req.body);
    const savedNewsletter = await newsletter.save();

    // If newsletter is created with published status, send emails
    if (savedNewsletter.status === 'published') {
      // Send newsletter to all subscribers in the background
      sendNewsletterToAllSubscribers(savedNewsletter, process.env.FRONTEND_URL || 'http://localhost:5173')
        .then(result => {
          console.log('Newsletter sending result:', result);
        })
        .catch(error => {
          console.error('Error sending newsletter:', error);
        });
    }

    res.status(201).json(savedNewsletter);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// UPDATE newsletter
router.put('/:id', async (req, res) => {
  try {
    const oldNewsletter = await Newsletter.findById(req.params.id);
    if (!oldNewsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }

    const newsletter = await Newsletter.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    // If status changed to 'published' and it wasn't published before, send emails
    if (newsletter.status === 'published' && oldNewsletter.status !== 'published') {
      // Send newsletter to all subscribers in the background
      sendNewsletterToAllSubscribers(newsletter, process.env.FRONTEND_URL || 'http://localhost:5173')
        .then(result => {
          console.log('Newsletter sending result:', result);
        })
        .catch(error => {
          console.error('Error sending newsletter:', error);
        });
    }

    res.json(newsletter);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// SEND newsletter to all subscribers (manual trigger)
router.post('/:id/send', async (req, res) => {
  try {
    const newsletter = await Newsletter.findById(req.params.id);
    if (!newsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }

    if (newsletter.status !== 'published') {
      return res.status(400).json({ error: 'Only published newsletters can be sent' });
    }

    const result = await sendNewsletterToAllSubscribers(
      newsletter, 
      process.env.FRONTEND_URL || 'http://localhost:5173'
    );

    res.json({
      message: result.message,
      sent: result.sent,
      failed: result.failed,
      total: result.total,
      errors: result.errors || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE newsletter
router.delete('/:id', async (req, res) => {
  try {
    const newsletter = await Newsletter.findByIdAndDelete(req.params.id);
    if (!newsletter) {
      return res.status(404).json({ error: 'Newsletter not found' });
    }
    res.json({ message: 'Newsletter deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

