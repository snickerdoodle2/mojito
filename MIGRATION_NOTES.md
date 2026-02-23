# Access Control Migration Notes

## Implementation Approach

We implemented terminal session access control using the `terminal_permissions` table approach. This document explains the design decisions and differences from alternative approaches.

## Our Implementation: `terminal_permissions`

### Schema

```sql
CREATE TABLE terminal_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES terminal_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  granted_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  permission_type TEXT NOT NULL DEFAULT 'read',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, user_id)
);
```

### Key Features

- **Simple permission model**: Currently supports only 'read' permission type
- **Email & Username invites**: Users can be invited by either username or email
- **Owner-based access**: Session creator is automatically the owner
- **Read-only invited users**: Invited users can view but not send commands
- **Defense-in-depth**: Security enforced at database (RLS), server, and frontend layers

### Access Levels

1. **Owner** (`accessLevel: 'owner'`)
   - Session creator
   - Full control: view output, send commands, invite users, close session

2. **Read** (`accessLevel: 'read'`)
   - Invited users
   - Can view output only
   - Cannot send commands or invite others

3. **None** (`accessLevel: 'none'`)
   - No access to the session

## Alternative Approach: `session_invites` with Roles

The `session_invites` approach (shown in your file) uses a more flexible role-based system:

```sql
CREATE TABLE session_invites (
  id UUID,
  session_id UUID,
  user_id UUID,
  invited_by UUID,
  role TEXT CHECK (role IN ('owner', 'viewer', 'editor')),
  ...
);
```

### Differences

| Feature | Our Implementation | Alternative Approach |
|---------|-------------------|---------------------|
| Table name | `terminal_permissions` | `session_invites` |
| Permission field | `permission_type` (TEXT) | `role` (TEXT with CHECK) |
| Supported roles | `read` only | `owner`, `viewer`, `editor` |
| Multiple owners | No (single creator_id) | Yes (via invites) |
| Extensibility | Easy to add types | Already has 3 roles |

### Why We Chose `terminal_permissions`

1. **Matches the plan**: The implementation plan specified this approach
2. **Simpler MVP**: Single permission type ('read') is sufficient for initial launch
3. **Clear ownership**: Single `creator_id` makes ownership unambiguous
4. **Easier to reason about**: Binary access (owner/read) is simple to understand

## Migration Enhancements

The final migration includes helper functions from both approaches:

### Helper Functions

```sql
-- Check if user has any access
user_has_session_access(session_id, user_id) → BOOLEAN

-- Get user's access level
get_user_session_access(session_id, user_id) → TEXT ('owner', 'read', or NULL)

-- Look up user by email
get_user_id_by_email(email) → UUID
```

### Helper Views

```sql
-- Combines user_profiles with auth.users.email
CREATE VIEW user_profiles_with_email AS ...
```

This view safely exposes email addresses for invitations without direct access to `auth.users`.

## Future Enhancements

If you want to expand to the role-based system later:

1. **Rename table**: `terminal_permissions` → `session_invites` (optional)
2. **Update permission_type**:
   ```sql
   ALTER TABLE terminal_permissions
   ADD CONSTRAINT check_permission_type
   CHECK (permission_type IN ('read', 'write', 'admin'));
   ```
3. **Update TypeScript types**: Add new permission types to `TerminalPermission`
4. **Update server logic**: Handle different permission levels in authorization checks
5. **Update UI**: Show different badges/controls for different permission levels

## Running the Migration

```bash
# In Supabase SQL Editor, run:
supabase/migrations/add_access_control.sql
```

This will:
- Add `creator_id` to `terminal_sessions`
- Create `terminal_permissions` table
- Set up secure RLS policies
- Create helper functions and views
- Add automatic `updated_at` triggers

## Security Model

### Database Layer (RLS)
- Policies prevent unauthorized reads/writes
- Works even if server code has bugs

### Server Layer
- All server functions validate `accessToken`
- Authorization checks before any operation
- Channel handlers reject unauthorized broadcasts

### Frontend Layer
- Read-only mode disables input UI
- Access level shown in badges
- Invitation UI only for owners

## Testing Checklist

After running the migration:

- [ ] Create session as User A (should be owner)
- [ ] Try to access as User B (should be denied)
- [ ] Invite User B by username (should succeed)
- [ ] Invite User B by email (should succeed)
- [ ] User B views session (read-only mode)
- [ ] User B tries to send command (should be blocked)
- [ ] Owner revokes User B's access
- [ ] User B loses access (should be denied)
