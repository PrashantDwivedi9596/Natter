import User from '../models/user.model.js'
import Message from '../models/message.model.js'
import { uploadChatMedia, hasImageKitConfig } from '../lib/imagekit.js'
import { getReceiverSocketId } from '../lib/socket.js'
export async function getUsersForSideBar(req, res) {
  try {
    const loggedInUserId = req.user._id

    const filteredUser = await User.find({
      _id: { $ne: loggedInUserId },
    }).select('-clerkId')

    res.status(200).json(filteredUser)
  } catch (error) {
    console.error('Error in getUsersForSidebar', error)
    res.status(500).json({ message: 'Internal Server error' })
  }
}

export async function getConversationsForSideBar(req, res) {
  try {
    const loggedInUserId = req.user._id
    const conversations = await Message.aggregate([
      // 1. Keep only the messages I sent or recieved.
      {
        $match: {
          $or: [{ senderId: loggedInUserId }, { receiverId: loggedInUserId }],
        },
      },

      // 2. collapse them into one row per chat partner, noting our latest message time
      {
        $group: {
          //the partner is the other person on the message (not me)
          _id: {
            $cond: [
              { $eq: ['$senderId', loggedInUserId] },
              '$receiverId',
              '$senderId',
            ],
          },
          lastMessageAt: { $max: '$createdAt' },
        },
      },

      // 3. Put the most recent conversation at the top.
      {
        $sort: {
          lastMessageAt: -1,
        },
      },
      // 4. Look up each partner's user profile (comes back as an array)
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      // 5. Pull that profile out of the array and make it the document
      { $replaceRoot: { newRoot: { $first: '$user' } } },
      // 6. Hide the private clerkId field from the result
      { $project: { clerkId: 0 } },
    ])

    res.status(200).json(conversations)
  } catch (error) {
    console.error('Error in getConversationsForSidenar', error)
    res.status(500).json({ message: 'Internal server error' })
  }
}

export async function getMessages(req, res) {
  try {
    const { id: userToChatId } = req.params
    const myId = req.user._id

    const messages = await Message.find({
      $or: [
        { senderId: myId, receiverId: userToChatId },
        { senderId: userToChatId, receiverId: myId },
      ],
    }).sort({ createdAt: 1 })

    res.status(200).json(messages)
  } catch (error) {
    console.errro('Error in getMessages', error)
    res.status(500).json({ message: 'Internal server error' })
  }
}

export async function sendMessage(req, res) {
  try {
    const { text } = req.body
    const { id: recieverId } = req.params
    const senderId = req.user._id

    let imageUrl = null
    let videoUrl = null

    if (req.file) {
      if (!hasImageKitConfig) {
        return res
          .status(500)
          .json({ message: 'Media upload is not configured' })
      }

      const url = await uploadChatMedia(req.file)
      if (req.file.mimetype.startsWith('video/')) videoUrl = url
      else imageUrl = url

      const newMessage = new Message({
        senderId,
        receiverId,
        text,
        image: imageUrl,
        video: videoUrl,
      })
      await newMessage.save()

      //todo: realtime with socketio

      const recieverSocketId = getReceiverSocketId(recieverId)
      //only sent the message in real time if the user is online
      if (recieverId) {
        io.to(recieverId).emit('newMessage', newMessage)
      }
      res.status(201).json(newMessage)
    }
  } catch (error) {}
}
