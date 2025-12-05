import express from 'express';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';
import crypto from 'crypto';

const router = express.Router();

// GET all subscribers (admin only)
router.get('/', async (req, res) => {
  try {
    const subscribers = await NewsletterSubscriber.find()
      .sort({ subscribedAt: -1 });
    res.json(subscribers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET active subscribers count
router.get('/count', async (req, res) => {
  try {
    const count = await NewsletterSubscriber.countDocuments({ status: 'active' });
    res.json({ count });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST - Subscribe to newsletter (public endpoint)
router.post('/subscribe', async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if already subscribed
    const existingSubscriber = await NewsletterSubscriber.findOne({ 
      email: email.toLowerCase().trim() 
    });

    if (existingSubscriber) {
      if (existingSubscriber.status === 'active') {
        return res.status(400).json({ error: 'Email is already subscribed' });
      } else {
        // Reactivate if previously unsubscribed
        existingSubscriber.status = 'active';
        existingSubscriber.subscribedAt = new Date();
        if (name) existingSubscriber.name = name;
        await existingSubscriber.save();
        return res.json({ 
          message: 'Successfully resubscribed to newsletter',
          subscriber: existingSubscriber 
        });
      }
    }

    // Create new subscriber
    const subscriber = new NewsletterSubscriber({
      email: email.toLowerCase().trim(),
      name: name || '',
      unsubscribeToken: crypto.randomBytes(32).toString('hex')
    });

    const savedSubscriber = await subscriber.save();
    res.status(201).json({ 
      message: 'Successfully subscribed to newsletter',
      subscriber: savedSubscriber 
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Email is already subscribed' });
    }
    res.status(400).json({ error: error.message });
  }
});

// POST - Unsubscribe from newsletter
router.post('/unsubscribe', async (req, res) => {
  try {
    const { email, token } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const subscriber = await NewsletterSubscriber.findOne({ 
      email: email.toLowerCase().trim() 
    });

    if (!subscriber) {
      return res.status(404).json({ error: 'Subscriber not found' });
    }

    // Verify token if provided
    if (token && subscriber.unsubscribeToken !== token) {
      return res.status(401).json({ error: 'Invalid unsubscribe token' });
    }

    subscriber.status = 'unsubscribed';
    await subscriber.save();

    res.json({ message: 'Successfully unsubscribed from newsletter' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// GET - Unsubscribe via token (for email links)
router.get('/unsubscribe/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const subscriber = await NewsletterSubscriber.findOne({ unsubscribeToken: token });

    if (!subscriber) {
      return res.status(404).json({ error: 'Invalid unsubscribe link' });
    }

    subscriber.status = 'unsubscribed';
    await subscriber.save();

    // Return HTML page for better UX
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Unsubscribed</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .success { color: green; }
          </style>
        </head>
        <body>
          <h1 class="success">✓ Successfully Unsubscribed</h1>
          <p>You have been unsubscribed from our newsletter.</p>
          <p>We're sorry to see you go!</p>
        </body>
      </html>
    `);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// DELETE - Remove subscriber (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const subscriber = await NewsletterSubscriber.findByIdAndDelete(req.params.id);
    if (!subscriber) {
      return res.status(404).json({ error: 'Subscriber not found' });
    }
    res.json({ message: 'Subscriber deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;

