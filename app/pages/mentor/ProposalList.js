
import React, { useEffect, useState } from "react";

import {
    View,
    Text,
    ScrollView,
    ActivityIndicator,
} from "react-native";

import ProposalCard from "./ProposalCard";
import ProposalModal from "./ProposalModal";

export default function ProposalList({
    badges,
    setBadges,
    loading,
    proposals = [],
    setProposals,
    fetchProposals,
}) {
    const [selectedProposal, setSelectedProposal] = useState(null);

    useEffect(() => {
        fetchProposals();
    }, []);

    // Loading skeleton
    if (loading) {
        return (
            <ScrollView
                className="flex-1 bg-gray-50 dark:bg-black"
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 35,
                }}
                showsVerticalScrollIndicator={false}
            >
                {[...Array(6)].map((_, index) => (
                    <View
                        key={index}
                        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 mb-4"
                    >
                        <View className="flex-row gap-4">

                            {/* Avatar skeleton */}
                            <View className="w-20 h-20 rounded-full bg-gray-300 dark:bg-gray-700" />

                            {/* Content skeleton */}
                            <View className="flex-1">

                                <View className="h-5 w-3/4 rounded bg-gray-300 dark:bg-gray-700" />

                                <View className="h-3 w-1/2 mt-3 rounded bg-gray-200 dark:bg-gray-700" />

                                <View className="h-3 w-2/3 mt-3 rounded bg-gray-200 dark:bg-gray-700" />

                                <View className="h-3 w-full mt-6 rounded bg-gray-200 dark:bg-gray-700" />

                                <View className="h-3 w-4/5 mt-2 rounded bg-gray-200 dark:bg-gray-700" />

                            </View>
                        </View>
                    </View>
                ))}
            </ScrollView>
        );
    }

    return (
        <View className="flex-1 bg-gray-50 dark:bg-black">

            <ScrollView
                className="flex-1"
                contentContainerStyle={{
                    padding: 16,
                    paddingBottom: 40,
                }}
                showsVerticalScrollIndicator={false}
            >

                {/* HEADER */}
                <Text className="text-2xl font-bold text-gray-900 dark:text-white border-b-2 border-blue-500 pb-3 mb-5">
                    Student Proposal
                </Text>

                {/* EMPTY STATE */}
                {proposals.length === 0 && (
                    <View className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-sm p-8 items-center justify-center">

                        <Text className="text-xl font-bold text-gray-900 dark:text-white">
                            No Proposal
                        </Text>

                        <Text className="text-sm text-gray-600 dark:text-gray-400 text-center mt-3 leading-6">
                            Students haven't sent any proposal request yet.
                        </Text>

                    </View>
                )}

                {/* PROPOSAL LIST */}
                {proposals.map((proposal) => (
                    <ProposalCard
                        key={proposal.id}
                        proposal={proposal}
                        onView={() => setSelectedProposal(proposal)}
                    />
                ))}

            </ScrollView>

            {/* PROPOSAL DETAILS MODAL */}
            {selectedProposal && (
                <ProposalModal
                    proposal={selectedProposal}
                    onClose={() => setSelectedProposal(null)}
                    setProposals={setProposals}
                    badges={badges}
                    setBadges={setBadges}
                />
            )}

        </View>
    );
}
