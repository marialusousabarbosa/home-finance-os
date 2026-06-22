# Auth Testing Playbook (saved from integration playbook)

## Step 1: Create Test User & Session in MongoDB
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend with curl
```bash
curl -X GET "$API/api/auth/me" -H "Authorization: Bearer $SESSION_TOKEN"
```

## Step 3: Browser test with cookie
Set cookie `session_token` for the domain with `httpOnly`, `secure`, `sameSite=None`.

## Checklist
- user_id is custom UUID
- All queries use `{"_id": 0}` projection
- /api/auth/me returns user data with cookie OR Bearer token
