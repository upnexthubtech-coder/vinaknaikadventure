const AdventureMedia = require('../models/AdventureMedia');
const mongoose = require('mongoose');
const { getGridFSBucket } = require('../utils/gridfs');

// @desc    Add new media
// @route   POST /api/media
// @access  Public
exports.addMedia = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'Please upload a file' });
    }

    const { title, type } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, error: 'Please add a title' });
    }

    // Determine type from file mimetype if not provided
    let mediaType = type;
    if (!mediaType) {
      mediaType = req.file.mimetype.startsWith('image/') ? 'image' : 'video';
    }

    // Write file to GridFS
    const bucket = getGridFSBucket();
    const filename = `${Date.now()}-${req.file.originalname}`;

    const uploadStream = bucket.openUploadStream(filename, {
      metadata: { contentType: req.file.mimetype }
    });

    uploadStream.end(req.file.buffer);


    uploadStream.on('close', async (file) => {
      try {
        let fileDoc = file;
        if (!fileDoc) {
          // Try to fetch the file by filename (most recent)
          const files = await bucket.find({ filename }).sort({ uploadDate: -1 }).limit(1).toArray();
          fileDoc = files[0];
        }
        if (!fileDoc) {
          console.error('GridFS uploadStream close event: file is undefined and could not be found in DB');
          return res.status(500).json({ success: false, error: 'File upload failed: file is undefined after upload.' });
        }
        const media = await AdventureMedia.create({
          title,
          type: mediaType,
          fileId: fileDoc._id,
          filename: fileDoc.filename,
          contentType: fileDoc.metadata?.contentType || req.file.mimetype,
          size: fileDoc.length
        });
        res.status(201).json({
          success: true,
          data: media
        });
      } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, error: err.message });
      }
    });

    uploadStream.on('error', (err) => {
      console.error(err);
      res.status(500).json({ success: false, error: 'Error uploading file to GridFS' });
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get all media with pagination and filtering
// @route   GET /api/media
// @access  Public
exports.getAllMedia = async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const type = req.query.type;
    const startIndex = (page - 1) * limit;

    let query = {};
    if (type && (type === 'image' || type === 'video')) {
      query.type = type;
    }

    const total = await AdventureMedia.countDocuments(query);
    const media = await AdventureMedia.find(query)
      .sort('-createdAt')
      .skip(startIndex)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: media.length,
      total: total,
      pagination: {
        page: page,
        limit: limit,
        totalPages: Math.ceil(total / limit),
        hasNext: startIndex + limit < total,
        hasPrev: page > 1
      },
      data: media
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get single media by ID
// @route   GET /api/media/:id
// @access  Public
exports.getMediaById = async (req, res) => {
  try {
    const media = await AdventureMedia.findById(req.params.id);
    
    if (!media) {
      return res.status(404).json({ success: false, error: 'Media not found' });
    }

    res.status(200).json({
      success: true,
      data: media
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get file from GridFS
// @route   GET /api/media/file/:id
// @access  Public
exports.getFile = async (req, res) => {
  try {
    const bucket = getGridFSBucket();
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    
    const files = await bucket.find({ _id: fileId }).toArray();
    
    if (!files || files.length === 0) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }
    
    const file = files[0];
    res.set('Content-Type', file.contentType);
    
    const downloadStream = bucket.openDownloadStream(fileId);
    downloadStream.pipe(res);
    
    downloadStream.on('error', () => {
      res.status(500).json({ success: false, error: 'Error streaming file' });
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Update media
// @route   PUT /api/media/:id
// @access  Public
exports.updateMedia = async (req, res) => {
  try {
    const { title, type } = req.body;
    
    let media = await AdventureMedia.findById(req.params.id);
    
    if (!media) {
      return res.status(404).json({ success: false, error: 'Media not found' });
    }

    media = await AdventureMedia.findByIdAndUpdate(
      req.params.id,
      { title, type },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      data: media
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Delete media
// @route   DELETE /api/media/:id
// @access  Public
exports.deleteMedia = async (req, res) => {
  try {
    const media = await AdventureMedia.findById(req.params.id);
    
    if (!media) {
      return res.status(404).json({ success: false, error: 'Media not found' });
    }

    // Delete file from GridFS
    const bucket = getGridFSBucket();
    await bucket.delete(media.fileId);
    
    // Delete media record from MongoDB
    await media.deleteOne();

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, error: error.message });
  }
};