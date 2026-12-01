import express from 'express'
import protectRoute from '../middleware/auth.middleware.js'
import { upload } from '../middleware/upload.middleware.js'
import {
  getConversationsForSideBar,
  getMessages,
  getUsersForSideBar,
  sendMessage,
} from '../controllers/message.controller.js'

const router = express.Router()

router.use(protectRoute)

router.get('/users', getUsersForSideBar)
router.get('/conversations', getConversationsForSideBar)
router.get('/:id', getMessages)
router.post('/send/:id', upload.single('media'), sendMessage) //frontend should also have the name as "media"

export default router
