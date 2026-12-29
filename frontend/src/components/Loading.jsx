export default function Loading({ message = 'Loading workspace configuration...' }) {
    return (
        <div className="status-screen">
            <p>{message}</p>
        </div>
    );
}
