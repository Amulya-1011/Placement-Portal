
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
                echo 'Source code downloaded successfully.'
            }
        }

        stage('Install Dependencies') {
            steps {
                dir('backend') {
                    sh 'npm ci'
                }
            }
        }

        stage('Automated Tests') {
            steps {
                dir('backend') {
                    sh 'npm test'
                }
            }
        }

        stage('Security Audit') {
            steps {
                dir('backend') {
                    sh 'npm audit --audit-level=high'
                }
            }
        }

        stage('Build Docker Image') {
            steps {
                sh 'docker build -t placement-portal-backend:${BUILD_NUMBER} ./backend'
            }
        }

        stage('Deploy Application') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'placement-jwt-secret',
                        variable: 'PLACEMENT_JWT_SECRET'
                    )
                ]) {
                    sh '''
                        set -eu

                        if [ -z "${PLACEMENT_JWT_SECRET:-}" ]; then
                            echo "ERROR: Jenkins deployment credential is missing."
                            exit 1
                        fi

                        IMAGE="placement-portal-backend:${BUILD_NUMBER}"

                        echo "Starting candidate deployment..."

                        docker rm -f placement-backend-candidate 2>/dev/null || true

                        docker run -d \
                            --name placement-backend-candidate \
                            --network placement-network \
                            -p 5002:5000 \
                            -e PORT=5000 \
                            -e MONGO_URI=mongodb://mongodb-placement:27017/placement_portal \
                            -e JWT_SECRET="$PLACEMENT_JWT_SECRET" \
                            "$IMAGE"

                        echo "Checking candidate health..."

                        HEALTHY=0

                        for attempt in $(seq 1 20); do
                            if docker exec placement-backend-candidate node -e "fetch('http://127.0.0.1:5000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"; then
                                HEALTHY=1
                                break
                            fi
                            sleep 3
                        done

                        if [ "$HEALTHY" -ne 1 ]; then
                            echo "Candidate deployment failed."
                            docker logs placement-backend-candidate || true
                            docker rm -f placement-backend-candidate || true
                            exit 1
                        fi

                        echo "Candidate deployment is healthy."

                        docker rm -f placement-backend-previous 2>/dev/null || true

                        docker stop placement-backend
                        docker rename placement-backend placement-backend-previous

                        if ! docker run -d \
                            --name placement-backend \
                            --network placement-network \
                            -p 5001:5000 \
                            -e PORT=5000 \
                            -e MONGO_URI=mongodb://mongodb-placement:27017/placement_portal \
                            -e JWT_SECRET="$PLACEMENT_JWT_SECRET" \
                            --restart unless-stopped \
                            "$IMAGE"; then

                            echo "Deployment failed. Restoring previous backend."

                            docker rename placement-backend-previous placement-backend
                            docker start placement-backend
                            docker rm -f placement-backend-candidate || true
                            exit 1
                        fi

                        echo "Checking production health..."

                        HEALTHY=0

                        for attempt in $(seq 1 20); do
                            if docker exec placement-backend node -e "fetch('http://127.0.0.1:5000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"; then
                                HEALTHY=1
                                break
                            fi
                            sleep 3
                        done

                        if [ "$HEALTHY" -ne 1 ]; then
                            echo "Production health check failed. Rolling back."

                            docker logs placement-backend || true
                            docker rm -f placement-backend || true
                            docker rename placement-backend-previous placement-backend
                            docker start placement-backend
                            docker rm -f placement-backend-candidate || true
                            exit 1
                        fi

                        docker rm -f placement-backend-candidate
                        docker rm -f placement-backend-previous

                        echo "Placement Portal deployed successfully."
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CI/CD pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check the stage logs.'
        }
    }
}
