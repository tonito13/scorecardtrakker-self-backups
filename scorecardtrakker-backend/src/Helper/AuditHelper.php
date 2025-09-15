<?php

declare(strict_types=1);

namespace App\Helper;

use App\Service\AuditService;
use Cake\Http\ServerRequest;
use Cake\Log\Log;

/**
 * Audit Helper
 * 
 * Helper functions for easy audit logging integration
 */
class AuditHelper
{
    /**
     * Log a scorecard action
     *
     * @param string $action
     * @param string $scorecardId
     * @param string $scorecardName
     * @param array $userData
     * @param \Cake\Http\ServerRequest $request
     * @param array $fieldChanges
     * @return void
     */
    public static function logScorecardAction(
        string $action,
        string $scorecardId,
        string $scorecardName,
        array $userData,
        ServerRequest $request,
        array $fieldChanges = []
    ): void {
        try {
            $companyId = $userData['company_id'] ?? 'default';
            $auditService = new AuditService($companyId);

            $clientInfo = AuditService::extractClientInfo($request);
            $userData = array_merge($userData, $clientInfo);

            $auditService->logScorecardAction(
                $action,
                $scorecardId,
                $scorecardName,
                $userData,
                $request->getParsedBody() ?? [],
                [],
                $fieldChanges
            );
        } catch (\Exception $e) {
            Log::error('Error logging scorecard action: ' . $e->getMessage(), [
                'action' => $action,
                'scorecard_id' => $scorecardId,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Log an employee action
     *
     * @param string $action
     * @param string $employeeId
     * @param string $employeeName
     * @param array $userData
     * @param \Cake\Http\ServerRequest $request
     * @param array $fieldChanges
     * @return void
     */
    public static function logEmployeeAction(
        string $action,
        string $employeeId,
        string $employeeName,
        array $userData,
        ServerRequest $request,
        array $fieldChanges = []
    ): void {
        try {
            $companyId = $userData['company_id'] ?? 'default';
            $auditService = new AuditService($companyId);

            $clientInfo = AuditService::extractClientInfo($request);
            $userData = array_merge($userData, $clientInfo);

            $auditService->logEmployeeAction(
                $action,
                $employeeId,
                $employeeName,
                $userData,
                $request->getParsedBody() ?? [],
                [],
                $fieldChanges
            );
        } catch (\Exception $e) {
            Log::error('Error logging employee action: ' . $e->getMessage(), [
                'action' => $action,
                'employee_id' => $employeeId,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Log an authentication action
     *
     * @param string $action
     * @param array $userData
     * @param \Cake\Http\ServerRequest $request
     * @param string $status
     * @param string $errorMessage
     * @return void
     */
    public static function logAuthAction(
        string $action,
        array $userData,
        ServerRequest $request,
        string $status = 'success',
        string $errorMessage = null
    ): void {
        try {
            $companyId = $userData['company_id'] ?? 'default';
            $auditService = new AuditService($companyId);

            $clientInfo = AuditService::extractClientInfo($request);
            $userData = array_merge($userData, $clientInfo);

            $auditService->logAuthAction(
                $action,
                $userData,
                $request->getParsedBody() ?? [],
                $status,
                $errorMessage
            );
        } catch (\Exception $e) {
            Log::error('Error logging auth action: ' . $e->getMessage(), [
                'action' => $action,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Log a generic action
     *
     * @param string $action
     * @param string $entityType
     * @param string $entityId
     * @param string $entityName
     * @param array $userData
     * @param \Cake\Http\ServerRequest $request
     * @param array $fieldChanges
     * @return void
     */
    public static function logAction(
        string $action,
        string $entityType,
        string $entityId,
        string $entityName,
        array $userData,
        ServerRequest $request,
        array $fieldChanges = []
    ): void {
        try {
            $companyId = $userData['company_id'] ?? 'default';
            $auditService = new AuditService($companyId);

            $clientInfo = AuditService::extractClientInfo($request);
            $userData = array_merge($userData, $clientInfo);

            $data = [
                'user_id' => $userData['user_id'] ?? 0,
                'username' => $userData['username'] ?? 'system',
                'action' => $action,
                'entity_type' => $entityType,
                'entity_id' => $entityId,
                'entity_name' => $entityName,
                'description' => ucfirst(strtolower($action)) . " {$entityType}: {$entityName}",
                'ip_address' => $userData['ip_address'] ?? null,
                'user_agent' => $userData['user_agent'] ?? null,
                'request_data' => $request->getParsedBody() ?? [],
                'status' => $userData['status'] ?? 'success',
                'error_message' => $userData['error_message'] ?? null,
            ];

            if (!empty($fieldChanges)) {
                $auditService->logActionWithDetails($data, $fieldChanges);
            } else {
                $auditService->logAction($data);
            }
        } catch (\Exception $e) {
            Log::error('Error logging action: ' . $e->getMessage(), [
                'action' => $action,
                'entity_type' => $entityType,
                'entity_id' => $entityId,
                'trace' => $e->getTraceAsString()
            ]);
        }
    }

    /**
     * Compare two arrays and generate field changes
     *
     * @param array $oldData
     * @param array $newData
     * @param array $fieldMapping
     * @return array
     */
    public static function generateFieldChanges(array $oldData, array $newData, array $fieldMapping = []): array
    {
        Log::debug('🔍 DEBUG: generateFieldChanges - Input data', [
            'old_data' => $oldData,
            'new_data' => $newData,
            'field_mapping' => $fieldMapping
        ]);

        $changes = [];

        foreach ($newData as $key => $newValue) {
            $oldValue = $oldData[$key] ?? null;
            
            Log::debug('🔍 DEBUG: generateFieldChanges - Comparing field', [
                'key' => $key,
                'old_value' => $oldValue,
                'new_value' => $newValue,
                'are_equal' => $oldValue === $newValue
            ]);
            
            if ($oldValue !== $newValue) {
                $fieldLabel = $fieldMapping[$key] ?? ucfirst(str_replace('_', ' ', $key));
                
                $change = [
                    'field_name' => $key,
                    'field_label' => $fieldLabel,
                    'old_value' => $oldValue,
                    'new_value' => $newValue,
                    'change_type' => $oldValue === null ? 'added' : 'changed',
                ];
                
                $changes[] = $change;
                
                Log::debug('🔍 DEBUG: generateFieldChanges - Change detected', [
                    'change' => $change
                ]);
            }
        }

        // Check for removed fields
        foreach ($oldData as $key => $oldValue) {
            if (!array_key_exists($key, $newData)) {
                $fieldLabel = $fieldMapping[$key] ?? ucfirst(str_replace('_', ' ', $key));
                
                $change = [
                    'field_name' => $key,
                    'field_label' => $fieldLabel,
                    'old_value' => $oldValue,
                    'new_value' => null,
                    'change_type' => 'removed',
                ];
                
                $changes[] = $change;
                
                Log::debug('🔍 DEBUG: generateFieldChanges - Removed field detected', [
                    'change' => $change
                ]);
            }
        }

        Log::debug('🔍 DEBUG: generateFieldChanges - Final changes', [
            'changes' => $changes,
            'changes_count' => count($changes)
        ]);

        return $changes;
    }

    /**
     * Extract user data from authentication result
     *
     * @param mixed $authResult
     * @return array
     */
    public static function extractUserData($authResult): array
    {
        Log::debug('🔍 DEBUG: extractUserData - Input authResult', [
            'auth_result' => $authResult,
            'is_valid' => $authResult ? $authResult->isValid() : false
        ]);

        if (!$authResult || !$authResult->isValid()) {
            Log::debug('🔍 DEBUG: extractUserData - Invalid auth result, returning system data');
            return [
                'user_id' => 0,
                'username' => 'system',
                'employee_name' => 'System',
                'company_id' => 'default',
            ];
        }

        $data = $authResult->getData();
        
        Log::debug('🔍 DEBUG: extractUserData - Auth data', [
            'data' => $data,
            'data_type' => gettype($data),
            'id' => $data->id ?? 'not_set',
            'username' => $data->username ?? 'not_set',
            'employee_name' => $data->employee_name ?? 'not_set',
            'company_id' => $data->company_id ?? 'not_set'
        ]);
        
        $userData = [
            'user_id' => $data->id ?? 0,
            'username' => $data->username ?? 'system',
            'employee_name' => $data->employee_name ?? $data->username ?? 'Unknown',
            'company_id' => (string)($data->company_id ?? 'default'),
        ];

        Log::debug('🔍 DEBUG: extractUserData - Final user data', [
            'user_data' => $userData
        ]);
        
        return $userData;
    }

    /**
     * Extract scorecard code from parsed answers
     *
     * @param array $answers
     * @return string
     */
    public static function extractScorecardCode(array $answers): string
    {
        Log::debug('🔍 DEBUG: extractScorecardCode - Input answers', [
            'answers' => $answers,
            'answers_type' => gettype($answers),
            'answers_count' => count($answers)
        ]);

        if (empty($answers)) {
            Log::debug('🔍 DEBUG: extractScorecardCode - Empty answers, returning Unnamed Scorecard');
            return 'Unnamed Scorecard';
        }

        // Handle nested structure (group ID -> field ID -> value)
        $flatAnswers = [];
        $answerKeys = array_keys($answers);
        
        Log::debug('🔍 DEBUG: extractScorecardCode - Answer keys', [
            'answer_keys' => $answerKeys,
            'first_key' => $answerKeys[0] ?? 'none',
            'first_key_type' => isset($answerKeys[0]) ? gettype($answers[$answerKeys[0]]) : 'none'
        ]);
        
        if (!empty($answerKeys)) {
            $firstKey = $answerKeys[0];
            if (is_array($answers[$firstKey])) {
                Log::debug('🔍 DEBUG: extractScorecardCode - Nested structure detected, flattening');
                // It's nested, flatten it
                foreach ($answers as $groupId => $groupAnswers) {
                    if (is_array($groupAnswers)) {
                        $flatAnswers = array_merge($flatAnswers, $groupAnswers);
                        Log::debug('🔍 DEBUG: extractScorecardCode - Flattened group', [
                            'group_id' => $groupId,
                            'group_answers' => $groupAnswers,
                            'flat_answers_so_far' => $flatAnswers
                        ]);
                    }
                }
            } else {
                Log::debug('🔍 DEBUG: extractScorecardCode - Flat structure detected');
                // It's already flat
                $flatAnswers = $answers;
            }
        }

        Log::debug('🔍 DEBUG: extractScorecardCode - Final flat answers', [
            'flat_answers' => $flatAnswers,
            'flat_answer_keys' => array_keys($flatAnswers)
        ]);

        // Get the first field value (scorecard code)
        $flatAnswerKeys = array_keys($flatAnswers);
        if (!empty($flatAnswerKeys)) {
            $scorecardCode = $flatAnswers[$flatAnswerKeys[0]] ?? 'Unnamed Scorecard';
            Log::debug('🔍 DEBUG: extractScorecardCode - Extracted scorecard code', [
                'first_key' => $flatAnswerKeys[0],
                'scorecard_code' => $scorecardCode
            ]);
            return $scorecardCode;
        }

        Log::debug('🔍 DEBUG: extractScorecardCode - No flat answer keys, returning Unnamed Scorecard');
        return 'Unnamed Scorecard';
    }
}
