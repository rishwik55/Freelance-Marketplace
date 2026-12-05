const mongoose = require('mongoose');
const http = require('http');
const express = require('express');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

dotenv.config({ path: path.resolve(__dirname, '.env') });

const connectDB = require('./config/db');
const User = require('./models/User');
const Project = require('./models/Project');
const Gig = require('./models/Gig');
const Offer = require('./models/Offer');
const Agreement = require('./models/Agreement');
const Order = require('./models/Order');
const Payment = require('./models/Payment');
const WorkSubmission = require('./models/WorkSubmission');
const ChangeRequest = require('./models/ChangeRequest');
const Dispute = require('./models/Dispute');
const Review = require('./models/Review');
const Notification = require('./models/Notification');
const Message = require('./models/Message');

const authRoutes = require('./routes/authRoutes');
const testRoutes = require('./routes/testRoutes');
const projectRoutes = require('./routes/projectRoutes');
const aiRoutes = require('./routes/aiRoutes');
const gigRoutes = require('./routes/gigRoutes');
const offerRoutes = require('./routes/offerRoutes');
const agreementRoutes = require('./routes/agreementRoutes');
const orderRoutes = require('./routes/orderRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const changeRoutes = require('./routes/changeRoutes');
const disputeRoutes = require('./routes/disputeRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reviewRoutes = require('./routes/reviewRoutes');

const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'Backend API is running successfully' });
});

app.use('/api/auth', authRoutes);
app.use('/api/test', testRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/gigs', gigRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/agreements', agreementRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/changes', changeRoutes);
app.use('/api/disputes', disputeRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reviews', reviewRoutes);

let server;
const TEST_PORT = 5055;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

const testResults = [];

function recordTest(id, name, suite, expected, actual, passed, details = '') {
  testResults.push({ id, name, suite, expected, actual, passed, details });
  const statusIcon = passed ? 'PASS' : 'FAIL';
  console.log(`[${statusIcon}] [${id}] ${suite} -> ${name}`);
  if (!passed) console.log(`       Details: ${details} | Expected: ${expected} | Actual: ${actual}`);
}

async function request(method, path, body = null, token = null) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null
  });

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }
  return { status: res.status, data };
}

async function runTests() {
  console.log('=== STARTING FREELANCE MARKETPLACE VERIFICATION TEST SUITE ===\n');
  await connectDB();

  server = app.listen(TEST_PORT);
  await new Promise(resolve => setTimeout(resolve, 500));

  const timestamp = Date.now();
  const clientEmail = `client_${timestamp}@test.com`;
  const freelancerEmail = `freelancer_${timestamp}@test.com`;
  const freelancer2Email = `freelancer2_${timestamp}@test.com`;
  const testPassword = 'Password123!';

  let clientToken, freelancerToken, freelancer2Token, adminToken;
  let clientId, freelancerId, freelancer2Id, adminId;
  let projectId, gigId, offerId, offer2Id, agreementId, orderId;

  try {
    // 1. Health check
    const health = await request('GET', '/api/health');
    recordTest('TC-01', 'Health Check Endpoint', 'System / Infra', 200, health.status, health.status === 200 && health.data?.status === 'success');

    // 2. Auth: Registration Client
    const regClient = await request('POST', '/api/auth/register', {
      name: 'Alice Client',
      email: clientEmail,
      password: testPassword,
      confirmPassword: testPassword,
      role: 'client'
    });
    recordTest('TC-02', 'Client Registration', 'Authentication', 201, regClient.status, regClient.status === 201 && regClient.data?.token != null);
    clientToken = regClient.data?.token;
    clientId = regClient.data?.user?._id;

    // 3. Auth: Registration Freelancer
    const regFreelancer = await request('POST', '/api/auth/register', {
      name: 'Bob Freelancer',
      email: freelancerEmail,
      password: testPassword,
      confirmPassword: testPassword,
      role: 'freelancer'
    });
    recordTest('TC-03', 'Freelancer Registration', 'Authentication', 201, regFreelancer.status, regFreelancer.status === 201 && regFreelancer.data?.token != null);
    freelancerToken = regFreelancer.data?.token;
    freelancerId = regFreelancer.data?.user?._id;

    // 4. Auth: Registration Freelancer 2 (for competing offer tests)
    const regFreelancer2 = await request('POST', '/api/auth/register', {
      name: 'Charlie Dev',
      email: freelancer2Email,
      password: testPassword,
      confirmPassword: testPassword,
      role: 'freelancer'
    });
    recordTest('TC-04', 'Secondary Freelancer Registration', 'Authentication', 201, regFreelancer2.status, regFreelancer2.status === 201);
    freelancer2Token = regFreelancer2.data?.token;
    freelancer2Id = regFreelancer2.data?.user?._id;

    // 5. Auth Validation: Short password (<6 chars)
    const regShortPass = await request('POST', '/api/auth/register', {
      name: 'Short Pwd',
      email: `short_${timestamp}@test.com`,
      password: '123',
      confirmPassword: '123',
      role: 'client'
    });
    recordTest('TC-05', 'Password Length Enforcement (<6 rejected)', 'Authentication', 400, regShortPass.status, regShortPass.status === 400);

    // 6. Auth Validation: Password mismatch
    const regMismatch = await request('POST', '/api/auth/register', {
      name: 'Mismatch Pwd',
      email: `mismatch_${timestamp}@test.com`,
      password: 'password123',
      confirmPassword: 'differentpassword',
      role: 'client'
    });
    recordTest('TC-06', 'Password Confirmation Enforcement', 'Authentication', 400, regMismatch.status, regMismatch.status === 400);

    // 7. Auth Security: Admin role rejection on public register
    const regAdminReject = await request('POST', '/api/auth/register', {
      name: 'Hacker Admin',
      email: `hacker_${timestamp}@test.com`,
      password: testPassword,
      confirmPassword: testPassword,
      role: 'admin'
    });
    recordTest('TC-07', 'Block Public Admin Registration', 'Authorization / Security', 400, regAdminReject.status, regAdminReject.status === 400);

    // 8. Auth: Duplicate Email rejection
    const regDuplicate = await request('POST', '/api/auth/register', {
      name: 'Duplicate Alice',
      email: clientEmail,
      password: testPassword,
      confirmPassword: testPassword,
      role: 'client'
    });
    recordTest('TC-08', 'Duplicate Email Prevention', 'Authentication', 400, regDuplicate.status, regDuplicate.status === 400);

    // 9. Auth: Login Valid Credentials
    const loginValid = await request('POST', '/api/auth/login', {
      email: clientEmail,
      password: testPassword
    });
    recordTest('TC-09', 'User Login Success', 'Authentication', 200, loginValid.status, loginValid.status === 200 && loginValid.data?.token != null);

    // 10. Auth: Login Invalid Password
    const loginBadPass = await request('POST', '/api/auth/login', {
      email: clientEmail,
      password: 'WrongPassword999'
    });
    recordTest('TC-10', 'Invalid Password Rejection', 'Authentication', 401, loginBadPass.status, loginBadPass.status === 401);

    // 11. Auth: Admin Login (using seeded account)
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@marketplace.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const loginAdmin = await request('POST', '/api/auth/login', {
      email: adminEmail,
      password: adminPassword
    });
    recordTest('TC-11', 'Admin Login Authenticated', 'Authentication', 200, loginAdmin.status, loginAdmin.status === 200 && loginAdmin.data?.user?.role === 'admin');
    adminToken = loginAdmin.data?.token;
    adminId = loginAdmin.data?.user?._id;

    // 12. Auth: Get Current Profile (/api/auth/me)
    const getMe = await request('GET', '/api/auth/me', null, clientToken);
    recordTest('TC-12', 'Profile Retrieval (JWT /me)', 'Authentication', 200, getMe.status, getMe.status === 200 && getMe.data?.user?.email === clientEmail);

    // 13. RBAC: Role Protected Test Endpoints
    const rbacClientOnClient = await request('GET', '/api/test/client', null, clientToken);
    const rbacFreelancerOnClient = await request('GET', '/api/test/client', null, freelancerToken);
    const rbacClientOnAdmin = await request('GET', '/api/test/admin', null, clientToken);
    const rbacAdminOnAdmin = await request('GET', '/api/test/admin', null, adminToken);

    recordTest('TC-13', 'RBAC: Client Access to Client Route', 'Authorization', 200, rbacClientOnClient.status, rbacClientOnClient.status === 200);
    recordTest('TC-14', 'RBAC: Freelancer Denied Client Route', 'Authorization', 403, rbacFreelancerOnClient.status, rbacFreelancerOnClient.status === 403);
    recordTest('TC-15', 'RBAC: Client Denied Admin Route', 'Authorization', 403, rbacClientOnAdmin.status, rbacClientOnAdmin.status === 403);
    recordTest('TC-16', 'RBAC: Admin Access to Admin Route', 'Authorization', 200, rbacAdminOnAdmin.status, rbacAdminOnAdmin.status === 200);

    // 17. AI Job Description Generator Endpoint
    const aiGen = await request('POST', '/api/ai/generate-job-description', {
      category: 'Web Development',
      idea: 'Real-time collaborative markdown note editor',
      features: 'User authentication, WebSocket synchronization, Export to PDF',
      budget: 15000,
      deadline: '14 days'
    }, clientToken);
    const aiPassed = aiGen.status === 200 && aiGen.data?.data?.title && Array.isArray(aiGen.data?.data?.recommendedSkills);
    recordTest('TC-17', 'AI Job Description Generator', 'AI Module', 200, aiGen.status, aiPassed, JSON.stringify(aiGen.data?.data?.title || aiGen.data));

    // 18. AI Endpoint: Missing prompt fields validation
    const aiMissing = await request('POST', '/api/ai/generate-job-description', {
      category: 'Web Development'
    }, clientToken);
    recordTest('TC-18', 'AI Generator Input Validation', 'AI Module', 400, aiMissing.status, aiMissing.status === 400);

    // 19. Project Creation by Client
    const createProj = await request('POST', '/api/projects', {
      title: 'Real-Time Markdown Collaboration Platform',
      category: 'Web Development',
      description: 'Need full-stack developer to create an interactive web app with Markdown preview, user workspace, and cloud storage.',
      requiredSkills: ['React.js', 'Node.js', 'Express.js', 'MongoDB'],
      requirements: ['JWT authentication', 'Live preview', 'Export docs'],
      budget: 15000,
      deadline: new Date(Date.now() + 14 * 86400000).toISOString()
    }, clientToken);
    recordTest('TC-19', 'Client Project Creation', 'Project Management', 201, createProj.status, createProj.status === 201 && createProj.data?.project?._id != null);
    projectId = createProj.data?.project?._id;

    // 20. Project Creation: Freelancer prohibited
    const projByFreelancer = await request('POST', '/api/projects', {
      title: 'Unauthorized Project',
      category: 'Design',
      description: 'This should be blocked',
      budget: 5000,
      deadline: new Date(Date.now() + 7 * 86400000).toISOString()
    }, freelancerToken);
    recordTest('TC-20', 'Freelancer Blocked from Posting Project', 'Authorization', 403, projByFreelancer.status, projByFreelancer.status === 403);

    // 21. Authenticated Project Discovery
    const browseProjs = await request('GET', '/api/projects', null, freelancerToken);
    recordTest('TC-21', 'Authenticated Project Discovery', 'Project Management', 200, browseProjs.status, browseProjs.status === 200 && browseProjs.data?.projects?.length > 0);

    // 22. Freelancer Gig Creation
    const createGig = await request('POST', '/api/gigs', {
      title: 'Full-Stack MERN Web Application Development',
      category: 'Web Development',
      description: 'I build responsive, high-performance web applications using MongoDB, Express, React, Node.js.',
      price: 15000,
      deliveryTime: 10,
      skills: ['React.js', 'Node.js', 'MongoDB', 'JavaScript']
    }, freelancerToken);
    recordTest('TC-22', 'Freelancer Gig Listing Creation', 'Gig Management', 201, createGig.status, createGig.status === 201 && createGig.data?.gig?._id != null);
    gigId = createGig.data?.gig?._id;

    // 23. Client Blocked from Creating Gig
    const gigByClient = await request('POST', '/api/gigs', {
      title: 'Client Trying to Sell Gig',
      category: 'Design',
      description: 'Should fail',
      price: 2000,
      deliveryTime: 2
    }, clientToken);
    recordTest('TC-23', 'Client Blocked from Creating Gig', 'Authorization', 403, gigByClient.status, gigByClient.status === 403);

    // 24. Offer Submission by Freelancer 1
    const subOffer1 = await request('POST', '/api/offers', {
      projectId: projectId,
      proposedPrice: 14500,
      proposedDeliveryTime: 12,
      proposalMessage: 'I have extensive experience building markdown platforms with Node and React.'
    }, freelancerToken);
    recordTest('TC-24', 'Freelancer Proposal / Offer Submission', 'Bidding / Offers', 201, subOffer1.status, subOffer1.status === 201 && subOffer1.data?.offer?._id != null);
    offerId = subOffer1.data?.offer?._id;

    // 25. Offer Submission by Freelancer 2 (Competing offer)
    const subOffer2 = await request('POST', '/api/offers', {
      projectId: projectId,
      proposedPrice: 15000,
      proposedDeliveryTime: 14,
      proposalMessage: 'I can deliver clean code and comprehensive unit tests within two weeks.'
    }, freelancer2Token);
    recordTest('TC-25', 'Competing Freelancer Proposal Submission', 'Bidding / Offers', 201, subOffer2.status, subOffer2.status === 201 && subOffer2.data?.offer?._id != null);
    offer2Id = subOffer2.data?.offer?._id;

    // 26. Client Blocked from Submitting Offer
    const offerByClient = await request('POST', '/api/offers', {
      projectId: projectId,
      proposedPrice: 10000,
      proposedDeliveryTime: 5,
      proposalMessage: 'Client bidding on own project'
    }, clientToken);
    recordTest('TC-26', 'Client Blocked from Submitting Bids', 'Authorization', 403, offerByClient.status, offerByClient.status === 403);

    // 27. Client Views Offers for Project
    const getOffers = await request('GET', `/api/offers/project/${projectId}`, null, clientToken);
    recordTest('TC-27', 'Client Listing Project Offers', 'Bidding / Offers', 200, getOffers.status, getOffers.status === 200 && getOffers.data?.offers?.length === 2);

    // 28. Client Accepts Offer 1 -> Verifies Agreement Creation & Auto-rejection of Offer 2
    const acceptOfferRes = await request('PATCH', `/api/offers/${offerId}/accept`, null, clientToken);
    const agreementCreated = acceptOfferRes.status === 200 && acceptOfferRes.data?.agreement != null;
    recordTest('TC-28', 'Offer Acceptance & Agreement Generation', 'Agreements', 200, acceptOfferRes.status, agreementCreated);
    agreementId = acceptOfferRes.data?.agreement?._id;

    // 29. Verify Offer 2 status was automatically set to 'rejected'
    const checkOffer2 = await request('GET', `/api/offers/${offer2Id}`, null, freelancer2Token);
    recordTest('TC-29', 'Auto-Rejection of Competing Proposals', 'Bidding / Offers', 'rejected', checkOffer2.data?.offer?.status, checkOffer2.data?.offer?.status === 'rejected');

    // 30. Verify Project status became 'closed'
    const checkProj = await request('GET', `/api/projects/${projectId}`, null, clientToken);
    recordTest('TC-30', 'Project Closure Upon Offer Acceptance', 'Project Management', 'closed', checkProj.data?.project?.status, checkProj.data?.project?.status === 'closed');

    // 31. Verify Agreement Terms match Accepted Offer & Project Scope
    const getAgmt = await request('GET', `/api/agreements/${agreementId}`, null, clientToken);
    const agmtTermsMatch = getAgmt.data?.agreement?.agreedPrice === 14500 && getAgmt.data?.agreement?.agreedDeliveryTime === 12;
    recordTest('TC-31', 'Agreement Terms Verification (Price & Delivery)', 'Agreements', 14500, getAgmt.data?.agreement?.agreedPrice, agmtTermsMatch);

    // 32. Order Creation from Agreement by Client
    const createOrd = await request('POST', '/api/orders', { agreementId }, clientToken);
    recordTest('TC-32', 'Order Initialization from Agreement', 'Order Lifecycle', 201, createOrd.status, createOrd.status === 201 && createOrd.data?.order?._id != null);
    orderId = createOrd.data?.order?._id;

    // 33. Duplicate Order Creation Prevention
    const dupOrd = await request('POST', '/api/orders', { agreementId }, clientToken);
    recordTest('TC-33', 'Duplicate Order Creation Prevention', 'Order Lifecycle', 409, dupOrd.status, dupOrd.status === 409);

    // 34. Order Details Retrieval
    const getOrd = await request('GET', `/api/orders/${orderId}`, null, clientToken);
    recordTest('TC-34', 'Order Retrieval & State Inspection', 'Order Lifecycle', 200, getOrd.status, getOrd.status === 200 && getOrd.data?.order?.status === 'pending');

    // 35. Start Order Freelancer (Pending -> In Progress)
    const startOrd = await request('PATCH', `/api/orders/${orderId}/start`, null, freelancerToken);
    recordTest('TC-35', 'Freelancer Order Start (pending -> in_progress)', 'Order Lifecycle', 200, startOrd.status, startOrd.status === 200 && startOrd.data?.order?.status === 'in_progress');

    // 36. Attempt Work Submission BEFORE Escrow Funded (Must Fail)
    const subBeforeFund = await request('POST', `/api/orders/${orderId}/submit`, {
      submissionMessage: 'Initial code delivered on GitHub repo https://github.com/alice/test',
      files: ['https://github.com/alice/test']
    }, freelancerToken);
    recordTest('TC-36', 'Escrow Guard: Block Deliverable Before Funding', 'Simulated Escrow', 400, subBeforeFund.status, subBeforeFund.status === 400);

    // 37. Client Funds Simulated Escrow
    const fundRes = await request('POST', `/api/payments/${orderId}/fund`, null, clientToken);
    const fundPassed = fundRes.status === 201 && fundRes.data?.payment?.status === 'held' && fundRes.data?.payment?.amount === 14500;
    recordTest('TC-37', 'Simulated Escrow Funding (status: held)', 'Simulated Escrow', 201, fundRes.status, fundPassed, `TxID: ${fundRes.data?.payment?.transactionId}`);

    // 38. Duplicate Escrow Funding Prevention
    const dupFund = await request('POST', `/api/payments/${orderId}/fund`, null, clientToken);
    recordTest('TC-38', 'Duplicate Funding Rejection', 'Simulated Escrow', 409, dupFund.status, dupFund.status === 409);

    // 39. Change Request: Propose Terms Adjustment (Order in_progress)
    const changeReq = await request('POST', '/api/changes', {
      orderId,
      description: 'Added support for Google Docs export format',
      reason: 'Client requested an additional export feature during active development',
      proposedAmount: 16000,
      proposedDeliveryTime: 15
    }, freelancerToken);
    recordTest('TC-39', 'Change Request Proposal', 'Scope & Terms Adjustment', 201, changeReq.status, changeReq.status === 201);
    const changeId = changeReq.data?.changeRequest?._id;

    // 40. Change Request: Client Approves Change Request via respond endpoint
    const changeApprove = await request('PATCH', `/api/changes/${changeId}/respond`, {
      status: 'accepted'
    }, clientToken);
    const changeApproved = changeApprove.status === 200 && changeApprove.data?.order?.amount === 16000;
    recordTest('TC-40', 'Change Request Approval & Order Scope Update', 'Scope & Terms Adjustment', 200, changeApprove.status, changeApproved);

    // 41. Freelancer Submits Work (Escrow is held, order in_progress)
    const submitWorkRes = await request('POST', `/api/orders/${orderId}/submit`, {
      submissionMessage: 'Full web application source code delivered with markdown live preview and unit tests.',
      files: ['https://github.com/test/repo', 'https://deploy.test/demo']
    }, freelancerToken);
    recordTest('TC-41', 'Work Deliverable Submission (order -> submitted)', 'Deliverables', 201, submitWorkRes.status, submitWorkRes.status === 201 && submitWorkRes.data?.order?.status === 'submitted');

    // 42. Client Requests Revision (Submitted -> In Progress)
    const revReq = await request('PATCH', `/api/orders/${orderId}/request-revision`, {
      reviewMessage: 'Please improve dark mode contrast in editor toolbar.'
    }, clientToken);
    recordTest('TC-42', 'Client Request Revision (order -> in_progress)', 'Deliverables / Revisions', 200, revReq.status, revReq.status === 200 && revReq.data?.order?.status === 'in_progress');

    // 43. Freelancer Re-Submits Work After Revision
    const resubmitRes = await request('POST', `/api/orders/${orderId}/submit`, {
      submissionMessage: 'Updated editor styling with polished high-contrast dark theme toolbar.',
      files: ['https://github.com/test/repo-v2']
    }, freelancerToken);
    recordTest('TC-43', 'Deliverable Re-submission Post-Revision', 'Deliverables', 201, resubmitRes.status, resubmitRes.status === 201 && resubmitRes.data?.order?.status === 'submitted');

    // 44. Client Approves Work -> Escrow Released -> Order Completed
    const approveWorkRes = await request('PATCH', `/api/orders/${orderId}/approve`, {
      reviewMessage: 'Outstanding implementation, verified all features and dark mode theme.'
    }, clientToken);
    const orderCompleted = approveWorkRes.status === 200 && approveWorkRes.data?.order?.status === 'completed' && approveWorkRes.data?.payment?.status === 'released';
    recordTest('TC-44', 'Work Approval, Escrow Release & Order Completion', 'Simulated Escrow', 200, approveWorkRes.status, orderCompleted);

    // 45. Client Submits Review for Freelancer
    const clientReview = await request('POST', '/api/reviews', {
      orderId,
      rating: 5,
      comment: 'Superb technical execution and communication. Completed project ahead of deadline!'
    }, clientToken);
    recordTest('TC-45', 'Client Reviews Freelancer (5-star rating)', 'Reputation & Reviews', 201, clientReview.status, clientReview.status === 201);

    // 46. Freelancer Submits Counter-Review for Client
    const freelancerReview = await request('POST', '/api/reviews', {
      orderId,
      rating: 5,
      comment: 'Clear specifications, fast feedback, and prompt milestone approval.'
    }, freelancerToken);
    recordTest('TC-46', 'Freelancer Reviews Client', 'Reputation & Reviews', 201, freelancerReview.status, freelancerReview.status === 201);

    // 47. Prevent Duplicate Review on Same Order (rejects with 409 or 400)
    const dupReview = await request('POST', '/api/reviews', {
      orderId,
      rating: 4,
      comment: 'Trying to review again'
    }, clientToken);
    const dupBlocked = dupReview.status === 400 || dupReview.status === 409;
    recordTest('TC-47', 'Duplicate Review Prevention', 'Reputation & Reviews', '400/409', dupReview.status, dupBlocked);

    // 48. Verify Rating Aggregation on User Profile
    const updatedFreelancer = await User.findById(freelancerId);
    const aggPassed = updatedFreelancer.rating === 5 && updatedFreelancer.reviewCount === 1;
    recordTest('TC-48', 'User Rating & Review Count Aggregate Computation', 'Reputation & Reviews', 5, updatedFreelancer.rating, aggPassed);

    // 49. Dispute Lifecycle Setup: Create a second project, offer, agreement, order, and fund escrow
    const proj2 = await request('POST', '/api/projects', {
      title: 'Dispute Flow Test Project',
      category: 'Mobile Development',
      description: 'React Native mobile app for dispute simulation test.',
      budget: 8000,
      deadline: new Date(Date.now() + 10 * 86400000).toISOString()
    }, clientToken);
    const p2Id = proj2.data?.project?._id;

    const off2 = await request('POST', '/api/offers', {
      projectId: p2Id,
      proposedPrice: 8000,
      proposedDeliveryTime: 8,
      proposalMessage: 'Ready to build mobile app.'
    }, freelancerToken);
    const o2Id = off2.data?.offer?._id;

    const acc2 = await request('PATCH', `/api/offers/${o2Id}/accept`, null, clientToken);
    const ag2Id = acc2.data?.agreement?._id;

    const ord2 = await request('POST', '/api/orders', { agreementId: ag2Id }, clientToken);
    const ord2Id = ord2.data?.order?._id;

    await request('PATCH', `/api/orders/${ord2Id}/start`, null, freelancerToken);
    await request('POST', `/api/payments/${ord2Id}/fund`, null, clientToken);

    // 50. Client Raises Dispute on Order 2
    const raiseDisp = await request('POST', '/api/disputes', {
      orderId: ord2Id,
      reason: 'Freelancer repository fails to build and key authentication features are missing.',
      gitRepoUrl: 'https://github.com/disputed-org/non-functional-repo'
    }, clientToken);
    const disputeId = raiseDisp.data?.dispute?._id;
    recordTest('TC-49', 'Dispute Filing with Git Repo URL & Justification', 'Dispute Management', 201, raiseDisp.status, raiseDisp.status === 201 && disputeId != null);

    // 51. Admin Retrieves Disputes
    const getDisps = await request('GET', '/api/disputes', null, adminToken);
    recordTest('TC-50', 'Admin Dispute Audit Queue Listing', 'Admin Audit', 200, getDisps.status, getDisps.status === 200 && getDisps.data?.disputes?.length > 0);

    // 52. Non-Admin Blocked from Resolving Dispute
    const clientResolve = await request('PATCH', `/api/disputes/${disputeId}/resolve`, {
      status: 'resolved_refunded',
      adminNotes: 'Client attempting self-resolution'
    }, clientToken);
    recordTest('TC-51', 'Non-Admin Blocked from Dispute Resolution', 'Authorization / Admin', 403, clientResolve.status, clientResolve.status === 403);

    // 53. Admin Resolves Dispute with Refund to Client
    const adminResolve = await request('PATCH', `/api/disputes/${disputeId}/resolve`, {
      status: 'resolved_refunded',
      adminNotes: 'Verified broken dependency tree in provided git repo. Full escrow refund approved to client.'
    }, adminToken);
    const dispResolved = adminResolve.status === 200 && adminResolve.data?.order?.status === 'cancelled' && adminResolve.data?.payment?.status === 'refunded';
    recordTest('TC-52', 'Admin Dispute Resolution (Escrow Refund & Cancellation)', 'Admin Audit / Escrow', 200, adminResolve.status, dispResolved);

    // 54. Messaging Endpoint: Send Message within Order Context
    const sendMsg = await request('POST', '/api/messages', {
      orderId: orderId,
      text: 'Hello Bob, looking forward to working on the next project together.'
    }, clientToken);
    recordTest('TC-53', 'Peer Messaging Dispatch within Order Context', 'Communication', 201, sendMsg.status, sendMsg.status === 201 && sendMsg.data?.message?._id != null);

    // 55. Notification Retrieval
    const getNotifs = await request('GET', '/api/notifications', null, freelancerToken);
    recordTest('TC-54', 'System Notification Inbox Retrieval', 'Notification Subsystem', 200, getNotifs.status, getNotifs.status === 200 && Array.isArray(getNotifs.data?.notifications));

  } catch (err) {
    console.error('Fatal error during test run:', err);
  } finally {
    if (server) server.close();
    await mongoose.disconnect();
  }

  const passedCount = testResults.filter(t => t.passed).length;
  const failedCount = testResults.filter(t => !t.passed).length;
  console.log(`\n=== TEST RUN SUMMARY ===`);
  console.log(`Total Executed: ${testResults.length}`);
  console.log(`Passed: ${passedCount}`);
  console.log(`Failed: ${failedCount}`);
  console.log(`Pass Rate: ${((passedCount / testResults.length) * 100).toFixed(1)}%`);

  fs.writeFileSync(
    path.resolve(__dirname, 'test_results.json'),
    JSON.stringify(testResults, null, 2)
  );
  console.log('Results written to test_results.json');
}

runTests();
