
pipeline {
    agent any

    tools {
        nodejs 'NodeJS-24'
    }

    stages {

        stage('Build') {
            steps {
                checkout scm

                dir('backend') {
                    bat 'npm ci'
                }

                bat 'docker build -t placement-portal-backend:${BUILD_NUMBER} ./backend'
            }
        }

        stage('Test & Security') {
            steps {
                dir('backend') {
                    bat 'npm test'
                    bat 'npm audit --audit-level=high'
                }
            }
        }

        stage('Deploy') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'placement-jwt-secret',
                        variable: 'JWT_SECRET'
                    )
                ]) {
                    bat '''
                        set -e

                        echo "Starting candidate deployment..."

                        docker rm -f placement-backend-candidate 2>/dev/null || true

                        docker run -d \
                            --name placement-backend-candidate \
                            --network placement-network \
                            -p 5002:5000 \
                            -e PORT=5000 \
                            -e MONGO_URI=mongodb://mongodb-placement:27017/placement_portal \
                            -e JWT_SECRET="$JWT_SECRET" \
                            placement-portal-backend:${BUILD_NUMBER}

                        sleep 15

                        docker exec placement-backend-candidate node -e "
                            fetch('http://127.0.0.1:5000/health')
                            .then(async response => {
                                if (!response.ok) process.exit(1);
                                const data = await response.json();
                                console.log(data);
                                if (data.status !== 'UP') process.exit(1);
                            })
                            .catch(() => process.exit(1));
                        "

                        echo "Candidate deployment health check passed."
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'Three-stage CI/CD pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Check the Console Output.'
        }
    }
}
