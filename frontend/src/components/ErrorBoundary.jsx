import { Component } from 'react';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }

    static getDerivedStateFromError() {
        return { hasError: true };
    }

    componentDidCatch(error) {
        console.error('[UI ErrorBoundary]', error);
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="status-screen" role="alert">
                    <h1>Something went wrong</h1>
                    <p>Please refresh the page or return to the login screen.</p>
                    <button type="button" onClick={this.handleReload}>
                        Reload App
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
