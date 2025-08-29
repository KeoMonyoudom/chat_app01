import { Router } from 'express';
import Message from '../models/Message.js';
import { auth } from '../utils/auth.js';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Messages
 *   description: Chat messages endpoints
 */

/**
 * @swagger
 * /api/messages:
 *   get:
 *     summary: "Get messages in a room"
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: room
 *         schema:
 *           type: string
 *         description: "Room name (default: lobby)"
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 500
 *         description: "Number of messages to return (default: 100)"
 *     responses:
 *       200:
 *         description: "List of messages"
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                   userId:
 *                     type: string
 *                   username:
 *                     type: string
 *                   text:
 *                     type: string
 *                   room:
 *                     type: string
 *                   createdAt:
 *                     type: string
 *                     format: date-time
 *                   updatedAt:
 *                     type: string
 *                     format: date-time
 *       401:
 *         description: "Unauthorized (missing or invalid token)"
 *       500:
 *         description: "Server error"
 */
router.get('/', auth(), async (req, res) => {
  try {
    const room = req.query.room || 'lobby';
    const limit = Math.min(parseInt(req.query.limit || '100', 10), 500);
    const items = await Message.find({ room })
      .sort({ createdAt: -1 })
      .limit(limit);
    return res.json(items.reverse());
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

/**
 * @swagger
 * /api/messages:
 *   post:
 *     summary: "Send a new message"
 *     tags: [Messages]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *                 example: "Hello everyone!"
 *               room:
 *                 type: string
 *                 example: "lobby"
 *     responses:
 *       201:
 *         description: "Message sent successfully"
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 _id:
 *                   type: string
 *                 userId:
 *                   type: string
 *                 username:
 *                   type: string
 *                 text:
 *                   type: string
 *                 room:
 *                   type: string
 *                 createdAt:
 *                   type: string
 *                   format: date-time
 *                 updatedAt:
 *                   type: string
 *                   format: date-time
 *       400:
 *         description: "Missing message text"
 *       401:
 *         description: "Unauthorized (missing or invalid token)"
 *       500:
 *         description: "Server error"
 */
router.post('/', auth(), async (req, res) => {
  try {
    const { text, room = 'lobby' } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Missing message text' });
    }

    const message = await Message.create({
      text: text.trim(),
      room,
      userId: req.user.id,
      username: req.user.username,
    });

    return res.status(201).json(message);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Server error' });
  }
});

export default router;
