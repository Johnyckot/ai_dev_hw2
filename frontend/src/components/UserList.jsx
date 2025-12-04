import '../styles/UserList.css'

export default function UserList({ users }) {
  return (
    <div className="user-list">
      <h3>Connected Users</h3>
      <div className="users">
        {users && users.length > 0 ? (
          users.map(user => (
            <div key={user.id} className="user-item">
              <span className="user-avatar">{user.name[0]}</span>
              <span className="user-name">{user.name}</span>
            </div>
          ))
        ) : (
          <div className="no-users">No users connected</div>
        )}
      </div>
    </div>
  )
}
