/**
 * TEST SUITE: Conversational AI Agent Quality & Chat Test
 * 
 * Verifies:
 * - Natural-language ChatGPT-style conversational responses
 * - No raw JSON or internal debug prefixes exposed to the user
 * - No "[Deterministic Mode]" or raw function call text in the response
 * - Tool calling occurs appropriately when live database data is required
 * - General conversational queries answered without unnecessary tool execution
 * - Sensitive operations properly require Human-in-the-Loop approval
 */

const BASE_URL = 'http://localhost:3000';

let officerCookie = '';
let passedCount = 0;
let failedCount = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passedCount++;
  } else {
    console.error(`❌ FAIL: ${message}`);
    failedCount++;
  }
}

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, body: json };
}

async function loginOfficer() {
  const reqRes = await request('/api/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER' }),
  });
  
  const otp = reqRes.body.mockOtp || '000000';
  const verifyRes = await request('/api/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email: 'officer@college.edu', role: 'OFFICER', otp }),
  });
  
  const rawCookie = verifyRes.headers.get('set-cookie');
  return rawCookie ? rawCookie.split(';')[0] : '';
}

async function runConversationalAgentTests() {
  console.log('============================================================');
  console.log('🤖 CONVERSATIONAL AI AGENT QUALITY & CHAT BEHAVIOR TEST');
  console.log('============================================================\n');

  officerCookie = await loginOfficer();
  assert(!!officerCookie, 'Officer session established');

  const testCases = [
    {
      query: 'Hello, what can you help me with?',
      expectedKeywords: ['placement', 'assistant', 'drives'],
      shouldCallTools: false,
      requiresApproval: false,
      description: 'General conversational greeting without tool execution',
    },
    {
      query: 'What placement drives are active?',
      expectedKeywords: ['TechNova', 'LPA'],
      expectedTool: 'getPlacementDrives',
      shouldCallTools: true,
      requiresApproval: false,
      description: 'Active placement drives inquiry',
    },
    {
      query: 'What is the placement rate?',
      expectedKeywords: ['placement rate', '%'],
      expectedTool: 'getPlacementAnalytics',
      shouldCallTools: true,
      requiresApproval: false,
      description: 'Campus placement rate analytics inquiry',
    },
    {
      query: 'Which branch has the highest placement rate?',
      expectedKeywords: ['Computer Science', 'placement rate'],
      expectedTool: 'getPlacementAnalytics',
      shouldCallTools: true,
      requiresApproval: false,
      description: 'Branch placement comparison inquiry',
    },
    {
      query: 'What skills are companies currently looking for?',
      expectedKeywords: ['demand', 'skill'],
      expectedTool: 'getPlacementAnalytics',
      shouldCallTools: true,
      requiresApproval: false,
      description: 'Market skills & competency gap inquiry',
    },
    {
      query: 'Why is Panel A a problem?',
      expectedKeywords: ['Panel A', 'disruption'],
      expectedTool: 'getScheduleConflicts',
      shouldCallTools: true,
      requiresApproval: false,
      description: 'Panel A conflict diagnosis inquiry',
    },
    {
      query: 'Fix the Panel A conflict.',
      expectedKeywords: ['Panel B', 'reallocation'],
      expectedTool: 'resolveException',
      shouldCallTools: true,
      requiresApproval: true,
      description: 'Autonomous exception resolution proposal',
    },
    {
      query: 'Generate a final selection proposal for TechNova.',
      expectedKeywords: ['Final Selection', 'TechNova'],
      expectedTool: 'proposeFinalSelection',
      shouldCallTools: true,
      requiresApproval: true,
      description: 'Final candidate selection proposal',
    },
    {
      query: 'Explain the proposed schedule to me.',
      expectedKeywords: ['Interview', 'Sessions'],
      expectedTool: 'getUpcomingInterviews',
      shouldCallTools: true,
      requiresApproval: false,
      description: 'Interview schedule explanation inquiry',
    },
  ];

  for (const t of testCases) {
    console.log(`\n--- Testing: "${t.query}" ---`);
    const res = await request('/api/agent/chat', {
      method: 'POST',
      headers: { Cookie: officerCookie },
      body: JSON.stringify({ message: t.query }),
    });

    assert(res.status === 200, `Chat API returned HTTP 200 for: "${t.query}"`);
    assert(res.body.success === true, 'Response marked as success');
    
    const reply = res.body.data?.response || '';
    assert(reply.length > 30, `Received non-empty response (${reply.length} chars)`);

    // Quality checks: No raw debug prefixes or raw JSON dumps
    assert(!reply.includes('[Deterministic Mode]'), 'No [Deterministic Mode] debug prefix in response');
    assert(!reply.includes('{"totalChecked"'), 'No raw unformatted JSON in response');
    assert(!reply.includes('functionCall'), 'No internal functionCall syntax exposed to user');

    // Keyword relevance check
    const hasExpectedKeyword = t.expectedKeywords.some((k) =>
      reply.toLowerCase().includes(k.toLowerCase())
    );
    assert(hasExpectedKeyword, `Response contains relevant content (matched: ${t.expectedKeywords.join(', ')})`);

    // Approval requirement check
    if (t.requiresApproval) {
      assert(res.body.data.requiresApproval === true, 'Human-in-the-Loop approval flag is TRUE');
    }

    // Tool execution check
    const toolCalls = res.body.data.toolCalls || [];
    if (t.shouldCallTools) {
      assert(toolCalls.length > 0, `Tool executed: ${toolCalls[0]?.toolName}()`);
      if (t.expectedTool) {
        assert(toolCalls[0]?.toolName === t.expectedTool, `Accurately executed expected tool: ${t.expectedTool}`);
      }
    } else {
      assert(toolCalls.length === 0, 'No tool executed for general conversational query');
    }

    console.log(`💬 Agent Response Preview:\n${reply.split('\n').slice(0, 3).join('\n')}\n...`);
  }

  console.log('\n============================================================');
  console.log(`🏆 CONVERSATIONAL QUALITY AUDIT: ${passedCount} PASSED, ${failedCount} FAILED`);
  console.log('============================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runConversationalAgentTests().catch((err) => {
  console.error('Test execution error:', err);
  process.exit(1);
});
