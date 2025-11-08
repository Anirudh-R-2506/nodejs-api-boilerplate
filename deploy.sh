#!/bin/bash

# XAM API Deployment Script - Production Ready
set -e  # Exit on any error

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_NAME="xam-api"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"

# Ensure we're in the correct directory
cd "$SCRIPT_DIR" || {
    echo -e "${RED}[ERROR]${NC} Failed to change to script directory: $SCRIPT_DIR"
    exit 1
}

print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to deploy for the first time
deploy() {
    print_status "Deploying XAM API for the first time..."
    
    # Build image
    print_status "Building image..."
    docker build -t xam-api:latest .
    
    # Start service
    print_status "Starting service..."
    docker compose -f "$COMPOSE_FILE" up -d
    
    # Wait for container to be ready
    print_status "Waiting for container to start..."
    sleep 15
    
    # Run migration status check
    check_migration_status
    
    print_success "Initial deployment completed!"
}

# Function to refresh deployment (optimized)
refresh() {
    print_status "Refreshing XAM API deployment..."

    # Build image with cache bust for source code
    print_status "Building image with layer caching (cache-bust for src)..."
    docker build --build-arg CACHE_BUST=$(date +%s) -t xam-api:latest .

    # Recreate container
    print_status "Recreating container..."
    docker compose -f "$COMPOSE_FILE" up -d --force-recreate

    # Wait for container to be ready
    print_status "Waiting for container to restart..."
    sleep 15

    # Check migration status
    check_migration_status

    print_success "Refresh completed!"
}

# Function to refresh deployment without cache
refresh_no_cache() {
    print_status "Refreshing XAM API deployment (no cache)..."

    # Build image without cache and with cache bust
    print_status "Building image without cache..."
    docker build --pull --no-cache --build-arg CACHE_BUST=$(date +%s) -t xam-api:latest .
    
    # Recreate container
    print_status "Recreating container..."
    docker compose -f "$COMPOSE_FILE" up -d --force-recreate
    
    # Wait for container to be ready
    print_status "Waiting for container to restart..."
    sleep 15
    
    # Check migration status
    check_migration_status
    
    print_success "Refresh completed!"
}

# Function to clear Redis queue data
clear_redis() {
    print_status "Clearing Redis queue data..."
    
    # Source environment variables
    if [ -f "$SCRIPT_DIR/.env" ]; then
        # Export environment variables from .env file
        export $(grep -v '^#' "$SCRIPT_DIR/.env" | grep 'STO_PASS=' | xargs)
    else
        print_error ".env file not found"
        return 1
    fi
    
    if [ -z "$STO_PASS" ]; then
        print_error "STO_PASS environment variable not found"
        return 1
    fi
    
    # Clear specific bee-queue keys
    print_status "Clearing bee-queue data from Redis..."
    
    # Use REDISCLI_AUTH environment variable to avoid password on command line
    docker exec -e REDISCLI_AUTH="$STO_PASS" xam-cache redis-cli EVAL "
        local keys = redis.call('KEYS', 'bq:*')
        for i=1,#keys do
            redis.call('DEL', keys[i])
        end
        return #keys
    " 0
    
    if [ $? -eq 0 ]; then
        print_success "Redis queue data cleared"
    else
        print_error "Failed to clear Redis queue data"
        return 1
    fi
}

# Function to refresh with Redis queue clear
refresh_clear_queues() {
    print_status "Refreshing XAM API deployment with queue clearing..."
    
    # Clear Redis queue data first
    clear_redis
    
    # Build image (Docker will use cache layers)
    print_status "Building image with layer caching..."
    docker build -t xam-api:latest .
    
    # Recreate container
    print_status "Recreating container..."
    docker compose -f "$COMPOSE_FILE" up -d --force-recreate
    
    # Wait for container to be ready
    print_status "Waiting for container to restart..."
    sleep 15
    
    # Check migration status
    check_migration_status
    
    print_success "Refresh with queue clearing completed!"
}

# Function to check migration status
check_migration_status() {
    print_status "Checking migration status..."

    # Try to get container ID using docker compose
    local container_id=$(docker compose -f "$COMPOSE_FILE" ps -q "$SERVICE_NAME" 2>/dev/null)

    # Fallback to docker ps if compose doesn't work
    if [ -z "$container_id" ]; then
        container_id=$(docker ps --filter "name=xam-api" --format "{{.ID}}" | head -n 1)
    fi

    if [ -n "$container_id" ]; then
        docker exec -it "$container_id" bunx prisma migrate status
    else
        print_error "No running XAM API container found"
        print_status "Current directory: $(pwd)"
        print_status "Compose file: $COMPOSE_FILE"
        return 1
    fi
}

# Function to run database migrations
migrate() {
    print_status "Running database migrations..."

    # Try to get container ID using docker compose
    local container_id=$(docker compose -f "$COMPOSE_FILE" ps -q "$SERVICE_NAME" 2>/dev/null)

    # Fallback to docker ps if compose doesn't work
    if [ -z "$container_id" ]; then
        container_id=$(docker ps --filter "name=xam-api" --format "{{.ID}}" | head -n 1)
    fi

    if [ -n "$container_id" ]; then
        docker exec -it "$container_id" bunx prisma migrate deploy
        print_success "Database migrations completed!"
    else
        print_error "No running XAM API container found"
        print_status "Current directory: $(pwd)"
        print_status "Compose file: $COMPOSE_FILE"
        return 1
    fi
}

# Function to install Ubuntu alias
install_alias() {
    print_status "Installing xam-api alias for Ubuntu..."
    
    local script_path="$(realpath "$0")"
    local alias_line="alias xam-api='$script_path'"
    
    # Add to .bashrc if not already present
    if ! grep -q "alias xam-api=" ~/.bashrc 2>/dev/null; then
        echo "$alias_line" >> ~/.bashrc
        print_success "Added xam-api alias to ~/.bashrc"
    else
        print_status "xam-api alias already exists in ~/.bashrc"
    fi
    
    # Add to .bash_aliases if it exists
    if [ -f ~/.bash_aliases ]; then
        if ! grep -q "alias xam-api=" ~/.bash_aliases; then
            echo "$alias_line" >> ~/.bash_aliases
            print_success "Added xam-api alias to ~/.bash_aliases"
        fi
    fi
    
    print_success "Installation complete!"
    print_status "Run 'source ~/.bashrc' or restart your terminal"
    print_status "Then use: xam-api deploy, xam-api refresh, etc."
}

# Function to show logs
logs() {
    local lines=${1:-50}
    docker compose -f "$COMPOSE_FILE" logs --tail="$lines" "$SERVICE_NAME"
}

# Function to save logs to file
save_logs() {
    local lines=${1:-1000}
    local timestamp=$(date +"%Y%m%d_%H%M%S")
    local log_file="$SCRIPT_DIR/logs/xam-api_${timestamp}.log"
    
    # Ensure logs directory exists
    mkdir -p "$SCRIPT_DIR/logs"
    
    print_status "Saving last $lines lines of logs to: $log_file"
    
    # Save logs with timestamp header
    {
        echo "=== XAM API Docker Logs ==="
        echo "Generated: $(date)"
        echo "Lines: $lines"
        echo "================================"
        echo ""
        docker compose -f "$COMPOSE_FILE" logs --tail="$lines" "$SERVICE_NAME" --no-color
    } > "$log_file"
    
    print_success "Logs saved to: $log_file"
    print_status "File size: $(du -h "$log_file" | cut -f1)"
}

# Function to show status
status() {
    docker compose -f "$COMPOSE_FILE" ps
}

# Function to stop service
stop() {
    print_status "Stopping XAM API service..."
    docker compose -f "$COMPOSE_FILE" down
    print_success "Service stopped"
}

# Help function
show_help() {
    cat << EOF
XAM API Deployment Script - Production Ready

Usage: $0 [COMMAND]

Commands:
    deploy              Initial deployment (build + start)
    refresh             Refresh deployment (rebuild + restart)
    refresh-no-cache    Refresh deployment without Docker cache
    refresh-clear-queues Refresh deployment with Redis queue clearing
    clear-redis         Clear Redis bee-queue data only
    migrate             Run database migrations
    migrate-status      Check database migration status
    status              Show service status
    stop                Stop the service
    logs [lines]        Show logs (default: 50 lines)
    save-logs [lines]   Save logs to file (default: 1000 lines)
    install-alias       Install 'xam-api' alias for Ubuntu
    help                Show this help

Examples:
    $0 deploy           # First time deployment
    $0 refresh          # Update and restart
    $0 refresh-no-cache # Update and restart without cache
    $0 refresh-clear-queues # Update, restart and clear Redis queues
    $0 clear-redis      # Clear Redis queue data only
    $0 migrate          # Run database migrations
    $0 migrate-status   # Check migration status
    $0 install-alias    # Install Ubuntu alias
    $0 logs 100         # Show 100 lines of logs
    $0 save-logs 500    # Save 500 lines to logs/xam-api_YYYYMMDD_HHMMSS.log

After installing alias:
    xam-api deploy      # Use from anywhere
    xam-api refresh     # Use from anywhere

EOF
}

# Main execution
case "${1:-help}" in
    deploy)
        deploy
        ;;
    refresh)
        refresh
        ;;
    refresh-no-cache)
        refresh_no_cache
        ;;
    refresh-clear-queues)
        refresh_clear_queues
        ;;
    clear-redis)
        clear_redis
        ;;
    migrate)
        migrate
        ;;
    migrate-status)
        check_migration_status
        ;;
    install-alias)
        install_alias
        ;;
    status)
        status
        ;;
    stop)
        stop
        ;;
    logs)
        logs "${2:-50}"
        ;;
    save-logs)
        save_logs "${2:-1000}"
        ;;
    help|--help|-h)
        show_help
        ;;
    *)
        print_error "Unknown command: ${1:-help}"
        show_help
        exit 1
        ;;
esac