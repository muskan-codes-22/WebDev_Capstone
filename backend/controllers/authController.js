const bcrypt = require("bcrypt");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");

/**
 * Helper to shape user data sent in API responses (never include password).
 */
const formatUserResponse = (user) => {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    githubId: user.githubId || null,
  };
};

/**
 * @desc    Register a new user or organizer
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email, and password.",
      });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    // Prevent public users from self-registering as admin
    const requestedRole = role ? role.toLowerCase() : "user";
    const allowedSignupRoles = ["user", "organizer"];
    if (!allowedSignupRoles.includes(requestedRole)) {
      return res.status(403).json({
        success: false,
        message: "Invalid role. Public registration is only allowed for 'user' or 'organizer'.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    // Hash the password using bcrypt before saving to MongoDB
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: requestedRole,
    });

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "User registered successfully.",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Registration failed.",
      error: error.message,
    });
  }
};

/**
 * @desc    Log in an existing user with email and password
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide both email and password.",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    // Handle users who originally signed up with GitHub OAuth and have no password
    if (!user.password) {
      return res.status(400).json({
        success: false,
        message: "This account uses GitHub login. Please continue with GitHub.",
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Login failed.",
      error: error.message,
    });
  }
};

/**
 * @desc    Get currently logged-in user profile
 * @route   GET /api/auth/me
 * @access  Private (requires valid JWT)
 */
const getCurrentUser = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUserResponse(req.user),
  });
};

/**
 * Helper to check if GitHub OAuth environment variables are configured.
 */
const isGitHubConfigured = () => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  return (
    Boolean(clientId) &&
    Boolean(clientSecret) &&
    clientId !== "your_github_client_id" &&
    clientSecret !== "your_github_client_secret"
  );
};

/**
 * @desc    Redirect user to GitHub OAuth consent page
 * @route   GET /api/auth/github
 * @access  Public
 */
const githubLogin = (req, res) => {
  if (!isGitHubConfigured()) {
    return res.status(500).json({
      success: false,
      message:
        "GitHub OAuth is not configured yet. Please add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in backend/.env.",
    });
  }

  const callbackUrl =
    process.env.GITHUB_CALLBACK_URL ||
    "http://localhost:5000/api/auth/github/callback";

  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID,
    redirect_uri: callbackUrl,
    scope: "user:email",
  });

  return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
};

/**
 * @desc    Handle GitHub OAuth callback, fetch profile, issue EventEase JWT
 * @route   GET /api/auth/github/callback
 * @access  Public
 */
const githubCallback = async (req, res) => {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

  try {
    const { code } = req.query;

    if (!code) {
      return res.redirect(`${clientUrl}/login?error=github_code_missing`);
    }

    if (!isGitHubConfigured()) {
      return res.redirect(`${clientUrl}/login?error=github_not_configured`);
    }

    // Step 1: Exchange temporary authorization code for a GitHub access token
    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
        }),
      }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenData.access_token) {
      return res.redirect(`${clientUrl}/login?error=github_token_failed`);
    }

    const githubHeaders = {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "EventEase-App",
    };

    // Step 2: Fetch the user's GitHub profile
    const profileResponse = await fetch("https://api.github.com/user", {
      headers: githubHeaders,
    });
    const githubProfile = await profileResponse.json();

    if (!githubProfile || !githubProfile.id) {
      return res.redirect(`${clientUrl}/login?error=github_profile_failed`);
    }

    // Step 3: Resolve email (if primary email is private, read from /user/emails)
    let userEmail = githubProfile.email;
    if (!userEmail) {
      const emailsResponse = await fetch("https://api.github.com/user/emails", {
        headers: githubHeaders,
      });
      const emails = await emailsResponse.json();

      if (Array.isArray(emails)) {
        const primaryEmail =
          emails.find((item) => item.primary && item.verified) ||
          emails.find((item) => item.verified) ||
          emails[0];
        userEmail = primaryEmail ? primaryEmail.email : null;
      }
    }

    if (!userEmail) {
      return res.redirect(`${clientUrl}/login?error=github_email_unavailable`);
    }

    const normalizedEmail = userEmail.toLowerCase().trim();
    const githubIdString = String(githubProfile.id);

    // Step 4: Find existing user by githubId or email, otherwise create a new user
    let user = await User.findOne({
      $or: [{ githubId: githubIdString }, { email: normalizedEmail }],
    });

    if (user) {
      // Link githubId if the user originally signed up with email/password
      if (!user.githubId) {
        user.githubId = githubIdString;
        await user.save();
      }
    } else {
      user = await User.create({
        name: githubProfile.name || githubProfile.login || "GitHub User",
        email: normalizedEmail,
        githubId: githubIdString,
        role: "user",
      });
    }

    // Step 5: Issue our own EventEase JWT and send the user back to the frontend
    const token = generateToken(user);
    return res.redirect(`${clientUrl}/oauth-success?token=${token}`);
  } catch (error) {
    console.error("GitHub OAuth error:", error.message);
    return res.redirect(`${clientUrl}/login?error=github_server_error`);
  }
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  githubLogin,
  githubCallback,
};
