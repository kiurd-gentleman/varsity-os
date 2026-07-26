<?php

namespace App\Services;

use App\Models\Admin\User;
use App\Models\Aggregator;
use App\Models\Client;
use App\Models\Commission;
use App\Models\Partner\User as PartnerUser;
use Illuminate\Support\Carbon;

/**
 * Ported from Commission.jsx's four calculators — moved server-side so
 * results are authoritative/auditable rather than client-computed and
 * merely persisted. Rule tables match the old app's
 * DEFAULT_COMMISSION_RULES / DEFAULT_REFERRAL_RATES /
 * DEFAULT_VISA_PAYOUT_DELAY_MONTHS / DEFAULT_PARTNER_COMMISSION.
 */
class CommissionService
{
    /** @var array<string, array{type: string, amount: float}> */
    private const VISA_COMMISSION_RULES = [
        'UK' => ['type' => 'fixed', 'amount' => 15000],
        'USA' => ['type' => 'fixed', 'amount' => 20000],
        'Canada' => ['type' => 'fixed', 'amount' => 18000],
        'Australia' => ['type' => 'fixed', 'amount' => 18000],
        'Germany' => ['type' => 'fixed', 'amount' => 12000],
        'Korea' => ['type' => 'fixed', 'amount' => 10000],
        'Other' => ['type' => 'percent', 'amount' => 10],
    ];

    private const REFERRAL_STAGE1 = 1000;

    private const REFERRAL_STAGE2 = 10000;

    private const PARTNER_FILE_OPEN_AMOUNT = 2000;

    private const PARTNER_VISA_AMOUNT = 8000;

    /** @var array<string, int> */
    private const VISA_PAYOUT_DELAY_MONTHS = [
        'UK' => 4, 'USA' => 3, 'Canada' => 3, 'Australia' => 3, 'Germany' => 2, 'Korea' => 2, 'Other' => 3,
    ];

    public function visaCommission(Client $client, string $country, float $revenue, User $createdBy): Commission
    {
        $rule = self::VISA_COMMISSION_RULES[$country] ?? self::VISA_COMMISSION_RULES['Other'];
        $amount = $rule['type'] === 'fixed' ? $rule['amount'] : round($revenue * $rule['amount'] / 100, 2);

        return Commission::create([
            'type' => 'visa',
            'client_id' => $client->id,
            'amount' => $amount,
            'status' => 'pending',
            'calc_breakdown' => ['country' => $country, 'rule' => $rule, 'revenue' => $revenue],
            'branch_id' => $createdBy->branch_id,
            'created_by' => $createdBy->id,
        ]);
    }

    public function referralStage(Client $client, PartnerUser $partner, int $stage, User $createdBy): Commission
    {
        $amount = $stage === 1 ? self::REFERRAL_STAGE1 : self::REFERRAL_STAGE2;

        return Commission::create([
            'type' => $stage === 1 ? 'referral_stage1' : 'referral_stage2',
            'recipient_user_id' => $partner->id,
            'recipient_type' => 'partner',
            'client_id' => $client->id,
            'amount' => $amount,
            'status' => 'pending',
            'calc_breakdown' => ['stage' => $stage],
            'branch_id' => $createdBy->branch_id,
            'created_by' => $createdBy->id,
        ]);
    }

    /**
     * Partner milestone commission is only payable once the visa-approval
     * date plus the country's payout-delay has elapsed.
     */
    public function partnerMilestoneEligibleAt(string $country, Carbon $visaApprovedAt): Carbon
    {
        $delayMonths = self::VISA_PAYOUT_DELAY_MONTHS[$country] ?? self::VISA_PAYOUT_DELAY_MONTHS['Other'];

        return $visaApprovedAt->copy()->addMonths($delayMonths);
    }

    public function partnerMilestone(Client $client, PartnerUser $partner, string $milestone, User $createdBy): Commission
    {
        $amount = $milestone === 'file_open' ? self::PARTNER_FILE_OPEN_AMOUNT : self::PARTNER_VISA_AMOUNT;

        return Commission::create([
            'type' => 'partner_milestone',
            'recipient_user_id' => $partner->id,
            'recipient_type' => 'partner',
            'client_id' => $client->id,
            'amount' => $amount,
            'status' => 'pending',
            'calc_breakdown' => ['milestone' => $milestone],
            'branch_id' => $createdBy->branch_id,
            'created_by' => $createdBy->id,
        ]);
    }

    public function aggregatorRelease(Aggregator $aggregator, float $grossAmount, string $currency, float $taxPercent, float $fxRate, User $createdBy): Commission
    {
        $netAfterTax = round($grossAmount * (1 - $taxPercent / 100), 2);
        $netLocalAmount = round($netAfterTax * $fxRate, 2);

        return Commission::create([
            'type' => 'aggregator_release',
            'aggregator_id' => $aggregator->id,
            'amount' => $netLocalAmount,
            'currency' => $currency,
            'status' => 'pending',
            'calc_breakdown' => [
                'gross_amount' => $grossAmount, 'tax_percent' => $taxPercent, 'fx_rate' => $fxRate,
                'net_after_tax' => $netAfterTax, 'net_local_amount' => $netLocalAmount,
            ],
            'branch_id' => $createdBy->branch_id,
            'created_by' => $createdBy->id,
        ]);
    }

    public function approve(Commission $commission): Commission
    {
        $commission->update(['status' => 'approved']);

        return $commission;
    }

    public function markPaid(Commission $commission): Commission
    {
        $commission->update(['status' => 'paid']);

        return $commission;
    }
}
