import React from 'react';
import { UsersRound, Shield, Calendar, HeartPulse, CheckCircle2, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCRM } from '../../context/CRMContext';
import { PageHeader, StatusBadge, EmptyState } from '../../components/common/UIPrimitives';
import { formatShortDate, formatINR } from '../../utils/formatters';

export const ClientFamilyPage: React.FC = () => {
  const { visibleClients, visibleFamilyMembers, visiblePolicies, getInsurerName } = useCRM();
  const primaryClient = visibleClients[0];

  const getPoliciesCoveringMember = (memberId: string, memberName: string) => {
    return visiblePolicies.filter((policy) =>
      (policy.coveredMembers || []).some(
        (cm) => cm.memberId === memberId || cm.memberName.toLowerCase() === memberName.toLowerCase()
      )
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Family"
        subtitle="Family members linked to your household and their active insurance coverage"
        breadcrumbs={[{ label: 'Client Portal', to: '/client/dashboard' }, { label: 'My Family' }]}
        actions={
          <Link
            to="/client/policies"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0D8A7E] hover:bg-[#0A6E65] text-white text-sm font-medium transition-colors"
          >
            <Shield className="w-4 h-4" />
            View All Policies
          </Link>
        }
      />

      <div className="p-4 rounded-2xl bg-[#EDF9F4] border border-[#D5EFE4] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#0D8A7E] shrink-0 mt-0.5" />
        <p className="text-xs text-slate-700 leading-relaxed">
          To add a newborn, dependent parent, or update family nominee details, please notify your insurance advisor so underwriting endorsements and KYC verification are processed accurately.
        </p>
      </div>

      {visibleFamilyMembers.length === 0 ? (
        <EmptyState
          icon={<UsersRound className="w-6 h-6" />}
          title="No family members linked yet"
          description="Your family dependents covered under your policies will appear here once linked by your advisor."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleFamilyMembers.map((member) => {
            const linkedPolicies = getPoliciesCoveringMember(member.id, member.name);
            return (
              <div
                key={member.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(15,34,58,0.03)]"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#E8F6F4] text-[#0D8A7E] font-bold flex items-center justify-center shrink-0">
                        {member.name
                          .split(' ')
                          .map((p) => p[0])
                          .join('')
                          .slice(0, 2)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-[#0F223A]">{member.name}</h3>
                        <p className="text-xs text-slate-500">
                          {member.relationship} of {primaryClient?.name || 'Primary'} · {member.gender}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={member.kycStatus} />
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>Date of Birth:</span>
                      <span className="font-medium text-[#0F223A]">{formatShortDate(member.dob)}</span>
                    </div>
                    {member.isPrimaryClient && (
                      <div className="flex items-center gap-2 text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Also holds an independent Primary Client profile</span>
                      </div>
                    )}
                    {member.medicalNotes && (
                      <div className="flex items-start gap-2 pt-1">
                        <HeartPulse className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span className="text-slate-600">{member.medicalNotes}</span>
                      </div>
                    )}
                  </div>

                  {/* Linked Coverage */}
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">
                      Active Policy Coverage ({linkedPolicies.length})
                    </p>
                    {linkedPolicies.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No active policy linked yet</p>
                    ) : (
                      <div className="space-y-2">
                        {linkedPolicies.map((pol) => {
                          const roleLink = (pol.coveredMembers || []).find(
                            (cm) =>
                              cm.memberId === member.id ||
                              cm.memberName.toLowerCase() === member.name.toLowerCase()
                          );
                          return (
                            <div
                              key={pol.id}
                              className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-[#0F223A]">
                                  {pol.policyNumber}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] text-slate-600">
                                  {roleLink?.role || 'Insured'}
                                </span>
                              </div>
                              <p className="text-slate-600 mt-1">
                                {pol.category} · {getInsurerName(pol.insurerId)} · Cover{' '}
                                <span className="font-medium text-[#0F223A] tabular-nums">
                                  {formatINR(pol.sumInsured)}
                                </span>
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
