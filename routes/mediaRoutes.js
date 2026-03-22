const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const {
  addMedia,
  getAllMedia,
  getMediaById,
  getFile,
  updateMedia,
  deleteMedia
} = require('../controllers/mediaController');

router.route('/')
  .post(upload.single('file'), addMedia)
  .get(getAllMedia);

router.route('/:id')
  .get(getMediaById)
  .put(updateMedia)
  .delete(deleteMedia);

router.get('/file/:id', getFile);

module.exports = router;