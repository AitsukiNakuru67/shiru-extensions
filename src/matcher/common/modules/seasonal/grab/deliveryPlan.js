/**
 * The exact file-selection intent passed from seasonal AutoGrab to the torrent client.
 *
 * Keeping this small transform separate makes the benchmark able to replay the delivery
 * plan without carrying a second, subtly divergent copy of enqueue's episode arithmetic.
 * It says which episode numbers the client is asked to find; the client still resolves
 * those numbers against the torrent's real file list. A provider can additionally name a
 * concrete in-torrent file. That is delivery guidance, not episode proof: the benchmark
 * records it separately and never lets it certify a textually different file.
 */
import { installmentAbsoluteRange, allowedSearchEpisodes, prequelContinuousPackMapping, prologueFirstKey, formatOf, relatedOf, titlesOf, zeroEpisodeTarget } from './episodeMapping.js'
import { foldAlnum, releaseEpisodeSpan, releaseSeasonSpan, seasonTokenFromReleaseTitle, unaccountedDerivativeMarker } from './titleNormalize.js'
import { extrasKindFromTitles } from './baselineOrSearch.js'
import { episodesFromFileName, wantedEpisodeFileIndexes, normalizeOrdinalSeasonLabels, tvdbSlotRenamed } from '../../anime/episodeFromName.js'
import { allPackNumberingOffsets, arcNamedSpecialsSubfolderRunFile, arcRangeFolderFile, bracketedEpisodeTitleIndex, chainSpanSubfolderEpisodeFile, chapterSpanPartitionJoinedFile, continuousTitledSeasonFile, countedOnNumbers, declaredContinuedEpisodeNumber, dedicatedOwnTitleSpecialsListedSpanFile, dedicatedSpecialsListedSpanPlusExtraFile, dualTitledTwoEpExtraFile, duplicateResolutionRomanOwnPartFile, seasonLabelCountsOn, dualNumberedFileIndex, exactPartitionJoinedOwnTitleFile, exactSpanJoinedPremiereOwnTitleFile, explicitSeasonStartAtOneFile, explicitSegmentSeasons, extraFolderRunFile, extraNamedRunFile, firstInBundledTwoOvaPackFile, firstWorkCombinedSequelSpanFile, franchiseOvaFolderExactHeadRunFile, franchisePackOwnSubtitleSubfolderRunFile, franchisePackUniqueOwnEpisodePartsFile, franchisePackUniqueOwnEpisodeTitleFile, franchiseSpecialsJoinedSynonymsFile, halfEpisodePastParentLoneFile, halfEpisodeRunFile, joinedFileSpan, letteredVolumeExtraFile, listedOvaOneSoleOvaInParentPackFile, listedOwnTitleAndYearUniqueSynonymFile, listedSpecialsOwnSubfolderRunFile, mirroredQualityOwnTitleExtraFile, moviePackRomanOrdinalFile, movieParentCodedExtraRunFile, multiPartMovieChainCombinedPackFile, nativeAndBonusProvenMovieFile, nativeBracketKindRunFile, nativeHeadColonOvaPackFile, numberedBoxOwnFolderRunFile, numberedColonHeadRangePackFile, numberedMoviePartSeriesFile, ofTotalBracketRunFile, ovaWithOnlySpecialRivalRunFile, ownLiteralSubfolderExactRunFile, extraMarkedPath, extraNotedPath, episodeTitleProofIndexes, extraParentPack, manifestPathsFor, mirroredQualityFolderFile, movieParentLoneExtraFile, otherSeriesExtraRunFile, otherSeriesLoneExtraFile, ovaParentExtraRunFile, ovaParentLoneSpecialFile, ovaParentNamedHalfEpisodeFile, ownSpecialTitledDualNumberOnaFile, ownTitleEpisodeSlotFile, parentFreeOwnSpecialsOmakePackFile, parentPackAoAliasSubfolderSpecialsRunFile, parentPackChronologicalFirstSpecialsRunFile, parentPackCountedOnExtraFile, parentPackCountedPlusKindRunFile, parentPackDedicatedOadFolderLoneFile, parentPackInlineExtrasRunFile, parentPackLonePvForPvTargetFile, parentPackNamedExtraSubfolderRunFile, parentPackOffsetSequelOvaRunFile, parentPackOmakeRunFile, parentPackOvaHalfEpisodePastParentFile, parentPackParentYearLoneSpecialFile, parentPackPrequelExtraOffsetRunFile, parentPackSoleAlternateLetteredEpisodeFile, parentPackSoleOvaVsNonOvaExtrasFile, parentPackSoleTrailingEpisodeFile, parentPackSubtitleAndKindLoneFile, parentPackSubtitleSubfolderLoneFile, parentPackUniqueCountLabeledExtraRunFile, parentSeasonSlotExtrasFile, parentSubfolderDeclaredNextEpisodeFile, parentSubfolderExactKindRunFile, partEpisodeRunFile, prequelPackListedSpecialsCountedOnRunFile, prequelPlusOwnExactSpanCountedOnFile, prequelSpecialOrdinalSubfolderFile, prequelTotalSpanSequelRunFile, seasonJoinedPairSubfolderFile, sequelExtendedOwnSubtitleRunFile, sequelPrologueZeroExtraFile, sequelWordBagInstallmentFile, seriesRunFileForFilm, sideStoryPackOwnSubtitleSpecialFile, slashSplitTwoPartEpisodeFile, soleOwnSubtitleVideo, specialSlotTitledPackFile, splitFilmPartOneFile, splitSeasonResetRunFile, singleVideoCompiledExtraFile, parentSpecialPlaceContinuationFile, parentPackLoneUnnumberedOvaForTwoEpOvaFile, parentPackUniqueOwnSubtitleStemExtraFile, standaloneCmSeriesExactPrefixRunFile, parentPackExactOwnTitleCompiledVideoFile, ownSpecialsTitledSeriesRunFile, standaloneTvShortDiscCompiledFile, firstWorkCombinedSequelSubtitleSpanFile, franchisePackQualifiedSubtitleRunFile, listedOwnTitleParentSpanSpecialRunFile, listedDistinctiveSubtitleSingleCompiledExtraFile, parentPackEpisodeZeroSpecialFile, listedOwnTitleAndKindSingleCompiledExtraFile, listedCustomSeasonMappedSeriesRunFile, franchisePackTvdbS00OwnSubtitleRunFile, ovaPackOwnSpecialsRunFile, parentPackDecimalMarkerSpecialFile, franchisePackNamedArcMovieOrdinalFile, parentPackSeasonZeroDistinctiveKeywordMovieFile, franchisePackParentSubfolderOwnNamedBonusRunFile, parentPackExtrasSubfolderExactSpRunFile, parentPackDualCountedKindRunFile, parentPackBonusVideoSpecialFile, yearQualifiedSeasonOneOvaRunFile, soleMovieMatchingBaseSeriesTitleFile, parentPackDistantRivalLoneSpecialFile, franchisePackKindTaggedOwnTitleFile, franchiseOwnLiteralSubfolderExactRunFile, parentPackSeasonOneSubfolderExactKindRunFile, prequelCountedOnSeasonSpecialsPackFile, parentPackDeclaredDecimalEpisodeFile, relatedPackUniqueOwnSubtitleSpecialFile, parentPackExtrasSubfolderKindRunWithLoneOvaFile, parentMovieExtrasEnumeratedDecimalCodesFile, moviePackSoleMovieWithCreditJunkFile, mirroredSubStyleMoviePackFile, firstInTwoWorkOvaMovieBundleFile, listedParenthesizedOwnSubtitleSingleOvaFile, listedSeasonTeaserPvSingleOnaFile, parentPackLiteralOwnTitleOvaSpecialFile, dedicatedParentSpecialsExactCountBonusShortRunFile, yearDisambiguatedCompilationMovieSingleVideoFile, parentPackSpecialsSubfolderShortRunWithConfirmedOneEpOvasFile, standaloneCompiledOnaWithCreditJunkFile, parentSeasonOneDeclaredNextEpisodeFile, standaloneOwnSynonymSingleOvaFile, twoEpOvaPackUnnumberedFirstFile, singleVideoExactOwnSpanOvaFile, ownTitleOvaWithSingleSideStoryExtraRunFile, standaloneTwoPartCompiledSpecialsPackFile, singleVideoOwnTitleOmakeSpecialFile, mirroredSubStyleSeriesRunFile, parentSpecialsDistinctSubtitleRunFile, listedFranchiseOvaPackCountPlusOneS00RunFile, parentPictureDramaExactCountPackFile, prequelPlusSequelJoinedPairSubfolderOvaFile, parentPackSoleBracketedSpPastRunFile, catalogAidParentPackCountedOvaEpisodeFile, oneEpOvaChainPackNumberedByInstallmentFile, alternativeTvSingleVideoOwnOvaFile, parentPackDistinctiveCharSubtitleSpecialFile, standaloneIntegralVersionCompiledOvaFile, singleVideoPluralNormalizedPromoOnaFile, parentPackListedPlusOvaSoleSubfolderFile, parentSeasonSubfolderTvdbSlotExtraFile, ovaAnthologyYearQualifiedSubfolderRunFile, catalogAidMatchedSingleVideoHeadOvaFile, parentPackExtraFolderCountedOvaRunFile, parentPackListedOvaExNumberedRunFile, singleVideoParentHeadExtraWithOwnSynonymFile, singleVideoSoleFranchiseOvaHeadTagFile, parentPackSpSubfolderExactOnaRunFile, publishedBeforeRivalOvaSingleVideoFile, zeroIndexedExactSeasonRunFile, listedMovieChainNumberedPackFile, catalogAidMatchedSubtitleSingleVideoFile, franchiseOvaSubfolderExactOwnTitleFile, franchisePackParentSpecialSlotFile, standaloneNativeTitledExactRunFile, anthologyListedSeriesOwnSubfolderRunFile, parentSubtitledArcSpecialInFranchiseSpecialsFile, franchiseSpecialsUniqueDistinctiveOwnWordExtraFile, parentCountSubfolderUniqueOwnSubtitleExtraFile, parentPackExtrasUniqueOwnSubtitleFile, extrasBundleUniqueRecapAfterEliminatingOtherExtrasFile, standaloneParentSpecialsGekijouTheaterExactCountRunFile, parentPackSpSubfolderJoinedOwnSubtitlePartitionFile, alternativeTvPackPlusLoneOvaFile, parentPackHyphenSubnumberedExtrasFile, standaloneListedExactSpanUnnumberedOwnTitleOvaFile, parentPackPreAirOffsetSpecialsRunFile, parentPackChronologicalFirstLoneSpecialFile, parentPackPostSoleEarlierSpecialRunLoneSpecialFile, parentPackIntegratedSpecialsOwnEpisodeTitleFile, parentPackSpSubfolderExactRunWithLaterExtraFile, franchisePackS00OwnLiteralTitleRunFile, earlierPartCombinedSpanRunFile, moviePrefixedExtraSingleVideoFile, listedSiblingBundleOwnSubfolderRunFile, otherSerialPackExactSpecialsSubfolderRunFile, characterPrefixedExactSpanExtraSingleVideoFile, parentPackUniqueOwnExtraFile, parentSeasonSubfolderHalfEpisodePastParentFile, flatMultiSeasonOwnVsSequelTagRunFile, otherSeasonSubfolderSoleHalfEpisodeOvaFile, moviePackOrdinalAndUniqueOwnWordFile, anthologyListedExactOwnTitleMovieFile, oneEpOvaPairNumberedLabelPackFile, parentPackSpecialsSubfolderOwnSubtitleRunFile, parentPackNumberedTvAndLoneSpecialSubfolderFile, twoPartMoviePairNumberedPackFile, zeroIndexedExactOwnOvaRunFile, soleOwnKindTitledCompiledSpecialFile, franchiseAnthologyExactNativeTitleFile, mangaSpecialPvSingleVideoFile, mkOrdinalCollectionRunFile, singleVideoHeadPromoFullVersionFile, movieShortOwnTitleSingleVideoFile, relatedSerialShortAnimeSingleVideoFile, prequelOvaExtraSingleVideoFile, franchiseTvOrdinalSeasonExactRunFile, parentPackSameYearNamedOvaCountedOnPlusOneFile, prequelSerialPackInlineSpecialsRunFile, bridgeOvaInPrequelYearPackFile, ownEpisodeSynonymsPerFilePackFile, parentHeadVariantUniqueOwnSubtitleSingleVideoFile, listedExtraSubtitleRunFile, cjkFullCountCompiledExtraSingleVideoFile, mirroredGroupCopiesOneEpExtraFile, colonHeadUniqueSubSingleVideoFile, singleVideoWordBagOwnSubtitleFile, anthologyProjectSingleVideoFile, compiledTwoPartMovieSingleVideoFile, unairedNextEpOwnTitledExtraSingleVideoFile, parentOvaSpanPlusExactSpRunFile, splitPartContinuousSpanRunFile, nativeGlossedListingExactRunFile, ownListedHalfEpisodeSpecialsPackFile, parentPackNumberedSeasonSubfolderExactSpRunFile, seasonSubfolderNativeGlossedExactRunFile, franchisePackOwnSubtitleContiguousSeriesRunFile, singleVideoCompiledSeasonSpanFile, franchisePackTitledOwnSubtitleFolderRunFile, standaloneNativeGlossedPartRunFile, singleVideoCompiledStandaloneOvaSpanFile, parentSeasonExtrasSubfolderExactRunFile, prequelCountedSeasonSubfolderRunFile, nativeGlossedPartNumeralExactPartitionFile, seasonNumeralPackExactTitledRunFile, prequelTvPlusOnaContinuationS01PackFile, standaloneDualColonHeadMovieSegmentsFile, standaloneWordPermutationExactRunFile, ownTitledOffsetSeasonZeroSpanPackFile, parentPackNumberedTrailingSpRunFile, soleParentExEpisodeSingleVideoFile, nativeTitledMovieDirectRootSubtitleFile, singleVideoDeclaredDecimalEpisodeOwnSynonymFile, soleNativeTitledCmOnaSingleVideoFile, primaryMultiEpOvaSeasonOneExactRunFile, franchiseHeadPrefixedOwnOvaSubfolderOrSingleFile, movieLiterallyNamedSpecialSingleVideoFile, firstWorkCombinedSequelChapterSplitPackFile, listedOwnSeasonSpecialRomanNumeralSingleVideoFile, singleVideoOneWordInsertedOwnSubtitleS00File, standaloneMovieFixedVsOriginalDuplicateFile, bilingualFullFolderShortHeadExactRunFile, flatMultiSeasonFirstSeasonUnsuffixedRunFile, prequelOvaVsRomanTwoSubfolderRunFile, mirroredResolutionRomanEpisodeSpecialFile, firstInOvaChainSeasonOneOwnArcRunFile, standaloneMovieNextYearReleaseFile, closingAsideUniqueSubtitleSingleExtraFile, exactOwnCountDisambiguatesAlternativeOwnerRunFile, bundledOwnSpanPlusExtrasExactRunFile, verifiedCandidatePreDashHeadExactRunFile, sequelOwnTitledSeasonSubfolderExactRunFile, moviePlusExtrasBundleExactFile, bundledFirstWorkAndDirectSequelPackFile, multiSeasonOwnClosingMarkSubfolderRunFile, sharedHeadThreePartContinuousChainPackFile, gluedSeasonWordEpisodeExactRunFile, franchisePackSoleOwnTitleKindVideoFile, sequelSeasonSubfolderExplicitSxeRunFile, parentTitlePlusDistinctiveOwnWordSubfolderRunFile, ownLiteralDisjointRangePartitionFile, bridgeSpecialSequelSeasonTwoPackFile, franchisePackSoleOwnMovieVideoFile, prequelSplitCourCombinedSeasonOnePackFile, bundledTwoWorkExactOwnPairFile, oneEpParentPlusSoleKindSpecialPairFile, firstSeasonAndDirectSequelFlatSplitPackFile, soleFranchiseYearMovieHeadSingleVideoFile, franchiseContinuousAbsoluteRunFile, symbolSuffixedDirectSequelSeasonTwoPackFile, franchisePackDedicatedMovieSubfolderSubtitleFile, arcRangeSubfolderExactAbsoluteSpanFile, parentPackSpSubfolderExactMainSpWithSubclipsFile, ownLiteralParenNumberedSpanPackFile, nativeTvPlusMovieBoxSoleTheatricalFile, multiSeasonFirstSeasonSubfolderBareS01DualNumFile, sequelTvPlusOvaPackSoleTitledOvaFile, laterSeasonParentOvaInMultiSeasonPackFile, singleVideoPremiereYearDistinctiveWordsExtraFile, ownExactTitleSubfolderUniformEpisodeRunFile, ownTitleSpanPackAcronymMainRunExcludingSSpecialsFile, franchisePackSeasonNumberDashOwnSubtitleSubfolderFile, standaloneTvColonHeadExactRunInPackFile, mainMovieVsPilotOrShortRivalSingleVideoFile, parentMovieIdentifiedOrdinalSpecialInFranchisePackFile, chronologicalMultiOvaTotalSumS00RunFile, standaloneCompiledMultiEpOvaExactTitleYearSingleVideoFile, ownUniqueFullTitleRootFolderHeadExactRunFile, compiledMultiEpExtraExactUniqueTitleSingleVideoFile, ownTitleSubfolderPairedSxeSpanRunFile, directSequelSeasonTwoUniqueTitleExactS02RunFile, franchisePackDedicatedOvaSubfolderExactCountOvaRunFile, standaloneTvPlusDirectOvaCountedOnExactRunFile, multiSeasonSequelSubfolderBareSxeExactRunFile, verifiedExactSpanPackSpaceNumberedRunFile, verifiedSingleMovieCandidatePipeTranslatedLeafFile, flatMultiSeasonYearPartitionedExactRunsFile, bundledMultiSeasonOwnSeasonSubfolderExactRunFile, laterSeasonParentSoleExtraWordMatchedInSeasonFolderFile, yearAnchoredTvMainSeriesSubfolderRunFile, exactCountUniqueAmongHomonymousExtrasPackFile, movieSoleRootVideoBesideExtrasSubfolderMatchingCandidateFile, uniqueOwnCandidateWordBagPrefixExactRunFile, cjkOwnSpecialHeadDashSpSingleVideoFile, verifiedExactSpanPackShortenedOwnPrefixRunFile, distinctTitledMultiEpOvaExactRunFile, multiPartInstallmentSynonymsExactSumPackFile, subtitledSequelSeasonBatchExactRunFile, standaloneExactOwnRunWithGlossedFolderFile, firstInstallmentYearAnchoredS01SingleOvaFile, standaloneColonSubtitleSingleVideoFile, standaloneMultiEpOvaWordPrefixStoryRunFile, sequelTvPackSolePilotSpecialFile, franchiseCompleteContinuousPackChainOffsetOvaFile, standaloneCompiledMultiEpOnaBdNextYearSingleVideoFile, singleVideoUniqueOwnTitleExactSpanExtraFile, standaloneCompiledMultiEpExactFullTitleSingleVideoFile, distinctTitledMultiEpOvaExactRunBesideSideExtrasFile, parentPackExtrasSubfolderCountPlusSequelSpecialRunFile, shortTitleExplicitKindMultiEpOvaExactRunFile, seriesPackDedicatedMovieSubfolderExactYearSoleMovieFile, compiledMultiEpExtraUniqueOwnTitleSingleVideoFile, uniqueOwnTitleRunWithAlternateLetterEpFile, kanjiCounterNativeRunInVerifiedSpanPackFile, singleVideoMovieUniqueSubtitleExactMatchFile, chapterSubfolderUniqueArcWordExactRunFile, parentPackTranslatedHeadTvPlusExactOvaRunFile, yearAnchoredExactCountOvaOadMixedNumberedRunFile, soleMovieZeroRivalMoviesOwnTitleExactSingleVideoFile, singleVideoBracketedZeroOvaMatchingCandidateKindFile, franchiseCollectionDottedOrdinalOwnSubtitleRunFile, ownTitleOvaPackShortHeadGluedKindRunFile, multiSeasonPackParentSeasonSpecialsSubfolderExactRunFile, flatMultiSeasonOwnTitleSingleDigitSxeExactRunFile, yearAnchoredOwnTitleInitialismSubtitleExactRunFile, ongoingSpecialsSeriesExactSpecialNumberFile, parentSeasonOnePackNextEpisodeExtraSubtitleFile, franchiseYearRangeCollectionSubfolderExactPremiereYearRunFile, firstOvaContinuousChainPlusDirectSequelPackFile, yearRangeRootFolderOwnTitleExactRunFile, ongoingTvExactContiguousPrefixRunExceedingShortSiblingsFile, yearAnchoredCandidateOwnTitleFolderLeadingEpNumberExactRunFile, franchiseCollectionYearTaggedOwnTitleSubfolderExactRunFile, firstSeasonContinuousS1PlusS2PackWithCommentaryExactRunFile, yearTaggedMultiYearSpecialSubfolderExactYearSingleVideoFile, alternativeTvPlusOvaSubfolderExactOvaRunFile, fullTitleCandidateOwnOvaSynonymExactCountRunFile, shortTitleTvSeriesYearAnchoredExactRunFile, soleParentShortOnaInParentTvSpecialsSubfolderExactRunFile, shortTitleTwoSeasonCompleteSeriesPrequelPlusSequelRunFile, bridgeExtraOvaPartNumberedExactCountRunFile, bridgeOvaCountedOnAfterPrequelOrLabeledOvaInFranchisePackFile, firstWorkOvaExactCountBareTitlePackExceedsOrDiffersFromSequelTvFile, earliestAiredUnsuffixedSerialS01ExactRunFile, compiledMultiEpOnaParentPrefixedUniqueOwnTitleSingleVideoFile, franchiseCollectionExactOwnTitleSubfolderEpisodeRangeBlockFile, standaloneNativeSonoNumberedEpisodeRunFile, franchiseCollectionExactYearOwnTitleSubfolderSoleVideoFile, shortTitleYearAnchoredCompiledTwoEpOvaSingleVideoFile, mirroredContainerSubfolderCleanMkvExactRunFile, listedUniqueSubtitleFranchiseSpecialsPtPairFile, franchisePackExactOwnTitlePlusKindExactRunFile, bilingualSlashBracketCandidateFirstNativeAliasExactBracketedRunFile, soleFranchiseOvaSingularVsPluralOwnTitleExactRunFile, standaloneColonHeadExactCaseOrEpisodeWordRunFile, sharedMovieSubseriesPackExactOwnTrailingSubtitleFile, soleParentSpecialInlineExHyphenNumberExactRunFile, franchiseCollectionExactYearNativeOwnTitleVolRunFile, soleParentOvaPackExactRunBesideUnnumberedRecapFile, parentTvRootCountedOnSpecialsBesideExtraSubfolderFile, bilingualSlashCandidateUniqueOwnTitleExactRunFile, franchisePackExtrasSubfolderExactUniqueOwnTitleRunFile, franchisePackS00SubfolderFirstSeasonPictureDramaExactRunFile, multiEpSpecialBareExactOwnTitleRunDisambiguatedByCountFile, uniqueOwnTitleOvaSpanPlusBonusSpecialPackFile, franchisePackExactOwnTitleSubfolderCodeXEpisodeRunFile, compoundPlusBundleExactOwnSubtitleRunFile, multiSeasonFranchisePackParentSpecialsSubfolderExactRunFile, franchisePackNumberedOvaInstallmentFile, franchisePackSpecialsS00UniqueProperNounTrailingWordFile, prequelTvPackSoleOvaArticleNormalizedSubtitleFile, alternativeTvPlusPilotPackSolePilotS00File, franchisePackExactUniqueOwnTitleOvaSingleVideoFile, franchisePackYearTaggedMoviesSubfolderArticleNormalizedMovieFile, franchisePackOvasSubfolderTranslatedParentHeadSpecialFile, parentTvPackNativeExEpisodeLoneSpecialFile, soleMovieUniqueColonHeadSingleVideoFile, franchisePackCharacterCornerCountryDemonymSpecialFile, franchisePackOwnSubtitleSubfolderExactEpisodeRunFile, bracketedOwnTitleGlossedExactYearS01RunFile, parentPackInterleavedS00ExactOwnTitleSortedRunFile, multiSeasonFirstSeasonSubfolderBareEpDotRunFile, soleSeriesVsSingleEpMovieAliasOwnerNativeEpisodeRunFile, standaloneNativeExactTitleOddInterleavedHashRunFile, parentTvPackPrologueMidAndEpilogueThreeSpecialsFile, standaloneNativeQuotedHashRunIgnoringKatakanaTrailerFile, gluedFinalOrEndSuffixExactRunFile, prequelOvaContinuousExactSumPackFile, anthologyExactCountSingleAbSplitPackFile, standaloneOwnTitleExactHashRunBesideSpecialsAndEdFile, firstSeasonCombinedDirectSequelSameYearS01ExactSumRunFile, standaloneRootS01ExactRunAllowingSpRecapLabelFile, standalonePvTitledExactRunFile, bilingualExactSpanGluedNativeRunBesideHalfEpFile, parentSeriesPackS00ExactRunFile, directPrequelSingleFileContinuousEpisodeFile, seasonSubfolderExactContiguousRangePartitionFile, ownTitleRootS01ExactEpRunFile, parentOnaPackCountedOnRootRunFile, exactSpanCandidateBareEpisodeTitleRunFile, standaloneVerifiedCandidateSharedPrefixExactPartitionFile, yearAnchoredParenthesizedKindExactRunFile, uniqueOwnTitleDeclaredSpanUniformSxeRunFile, franchisePackOwnKeywordSubfolderParentOvasPlusSp1AndSoleRemainingSpecialFile, ownArcBatchParenthesizedEpContiguousRunFile, soleMainSeriesOwnTitleSpaceNumberedExactRunBesideHalfEpAndSpecialsFile, parentTvPackSeason1PlusSoleS00CompiledOvaFile, directPrequelOwnSubtitleContinuousS01RunFile, uniqueColonHeadExactEpisodeRunIgnoringEndThemesFile, franchiseOwnTitleSeasonSubfolderContinuousExactCountRunFile, standalonePrologueZeroPlusMainS01EndRunFile, verifiedSeasonOneCandidateArticleNormalizedRootExactRunFile, yearAnchoredFolderMinorSpellingExactRunBesideHalfEpFile, standaloneZeroIndexedExactRunBesideHalfEpFile, onaUniqueProperNounSubtitleOvaTaggedPartRunFile, uniqueOwnTitleUnderscoreSpaceNumberedExactRunBesideUnnumberedSpecialsFile, parentExactExSpanRunFile, threeSeasonPrequelTargetSequelExactSumContinuousPackFile, seasonOneAndTwoCombinedPackChainOffsetDirectRootRunFile, ownTitleRangePartitionPlusDirectSequelOvaExactSumFile, multiSeasonDashSubfolderExactEpisodeRunAllowingParenExtraTagFile, commaListedMultiPartOwnSynonymSingleVideoFile, parentSeasonOneSpecialsNumberedSubfolderExactRunFile, parentSeasonOneSubfolderOwnSubtitleExactRunFile, verifiedSpanPackKanjiCounterExactRunFile, parentTvPackSoleMultiEpSpecialUniformRunFile, verifiedShortSubTitleExactSpaceNumberedRunFile, colonHeadChainExactSumBatchPackFile, verifiedZeroIndexedExactRunFile, ovaExpandedOrSubfolderExactRunFile, verifiedCandidatePairedAndEpisodeFile, parentTvPlusExactSumSpecialsContinuousPackFile, parentPackSpecialsSubfolderZeroIndexedSpRunFile, multiSeasonChainExactSumContinuousPackFile, uniqueColonSubtitleExactRunResolvingBridgeSeasonTagFile, firstInstallmentNumberedOneSubfolderGluedDigitExactRunFile, standaloneExactCountPlusSoleHalfEpFinaleFile, franchisePackChainOffsetOwnSubfolderExactRunFile, firstSeasonContinuousMultiSeasonSpanBatchPackFile, sequelSeasonNumberedSubfolderGluedDigitChainRunFile, seasonOneSubfolderKanjiEpisodeExactRunFile, singleVideoCompiledExactSpanYearAnchoredSpecialFile, standaloneCompiledMultiEpOvaSoleFeatureBesideBonusAndTrailerFile, verifiedSequelBatchExactOffsetContiguousRunFile, franchisePackRepeatedPictureDramaSeasonSliceFile, verifiedSpanDedicatedSpecialsBareSpEpisodeRunFile, standaloneMicroShortCompiledWeeklyEpisodeRunFile, standaloneTwoEpOvaExactOwnTitleCompiledSingleVideoFile, sequelOvaChainRomanTwoMirroredCensoredEditionFile, verifiedCandidateNumericIdPrefixedEpisodeSlugExactRunFile, trilogySetsugetsukaMakiSingleVideoFile, verifiedCandidateMixedSingleAndPairedParenEpisodePartitionFile, standaloneNativeOrTitleBracketedExactRunBesideExtrasFile, standaloneNativeKanjiEpisodeRunWithCountTagFile, standaloneNativeTitleFolderLeadingNumberedExactRunFile, standaloneYearRangeBareEpisodeDashTitleExactRunFile, parentPackSoleCompiledPictureDramaInExtrasSubfolderFile, parentTvPackExtraSubfolderExactOwnTitleSpecialFile, parentBdPackVideoExtrasSubfolderExactSpRunFile, anthologyMultiSegmentMovieExactTitleYearCompiledSingleVideoFile, standaloneMultiEpOvaNoSerialRelationsCompiledSingleVideoFile, firstOvaAndDirectSequelOvaCombinedFlatYearPackFile, nativeTitleMixedKanjiAndSpaceNumberedExactRunFile, bridgeTwoEpOvaVerbatimEpisodeTitlePairInMultiSeasonPackFile, soleMultiEpTvVsSingleEpMovieAliasOwnerExactS01RunFile, yearAnchoredLongRunningNativeHashRunWithAltSourceSubfolderFile, standaloneVerifiedCandidateAnimeSubfolderExactRunBesideRecapSpFile, franchiseOvaBoxSpecificOvaTitleBracketedRunFile, parentTvPackFlatExactSpRunFile, soleTvCompleteRangeRunWithPairedRecapAndExtrasFile, standaloneTwoEpSpecialDistinctTitlePairFile, franchisePackSeasonSpSubfolderCountedOnMiniAnimeRunFile, standaloneMultiFolderPartitionedS01ExactRunFile, nativeTitleUniqueYearSubfolderExactRunBesideHalfEpsFile, firstSeasonCombinedDirectSequelSpecialsPreRemakeS01ExactSumRunFile, distinctTitledNativeHashRunBesideJapaneseBdExtrasFile, franchisePackDedicatedOwnPluralSpecialsSubfolderSoleCompiledVideoFile, nativeZeroIndexedEpisodeRunBesideSpecialEpisodeAndCvExtrasFile, nativeTitleUniqueYearLeafExactRunFile, multiSeasonS1SubfolderNativeTightHyphenExactRunFile, verifiedCandidateKoreanHwaEpisodeExactRunFile, franchisePackNumberedDistinctWordSubfolderRoundRunFile, multiSeasonChainExactSumContinuousDotRunWithPairedEpFile, parentBdBoxCompiledOwnTitledRangeExtraFile, standaloneBrandColonExactSpanRunBesideMvFile, sharedColonHeadSequelSeasonSingleVideoFile, singleVideoCompiledExtrasUniqueOwnSubtitleFile, prequelChainOffsetContinuousBatchRunFile, franchisePackOwnSubtitleSubfolderDiscEpisodeExactRunFile, multiSeasonFirstSeasonUnsuffixedTitleSubfolderExactRunFile, parentBdBoxSpTaggedMiniAnimeOrTheaterExactRunFile, franchisePackSpecialsOwnTitleSubfolderExactTrailingEpisodeRunFile, parentTvPackExtrasSubfolderSoleCompiledOmakeTheaterFile, ownTitleSpecialExactRunBesideSequelExtraEditionFile, firstSeasonPartContinuousBatchFile, continuousAllSeriesTvAbsoluteRunFile, multiSeasonPrefixedSeasonSubtitleSubfolderExactSxeRunFile, parentPackFlatOwnOmakeExactRunFile, parentSpecialsPictureDramaPdExactRunFile, standaloneOwnTitleParenthesizedNumberExactRunFile, tvShortYearTaggedShortsExactRunFile, ownNumberedTitleGluedEpisodeExactRunFile, directPrequelOwnSubtitleSplitPartContinuousEpRunFile, sequelBatchSeriesPremiereYearFolderExactSxeRunFile, standaloneNativeKanjiEpisodeRunWithVersionTagFile, yearDisambiguatedSequelNativeSpaceNumberedExactRunFile, standaloneDeclaredPrefixSpanExactS01RunFile, standaloneLongTitleDistinctiveFinalWordOvaExactRunFile, sequelCombinedS1PlusS2ContinuousWithCommentaryExactRunFile, yearAnchoredNumberedOwnTitleIncompleteBatchExactEpFile, standaloneYearAnchoredS01WithExtrasExactRunFile, standaloneCompiledEpisodeRangePartitionFile, standaloneOwnTitleLangFolderTorrentAliasEpisodeRunFile, standaloneTorrentDeclaredCjkAliasFlatNearCompleteRunFile, sequelOwnTitleSingleEpsSubfolderTorrentAliasEpRunFile, sequelMultiSeasonDeclaredExactSumRangeWithMergedEpFile, standaloneNativeKanjiLeadingEpTrailingAliasExactRunFile, sequelOngoingContinuousDeclaredRangeExactRunFile, bundledTwoWorkOwnExactTitleCompiledShortFeatureFile, cjkSeriesOrdinalRemakeExactRunFile, ownTitleExactFolderSingleCharTypoLeafExactRunFile, standaloneOwnTitleCompiledRangesFullCoverageFile, standaloneShortNativeAliasParenthesizedKanjiEpFile, ownTitleDeclaredPartialSpanExactRunFile, exactOwnTitleOmittedGenericAnimeWordLeafExactRunFile, multiSeasonUnicodeRomanSubfolderExactEpFile, sequelContinuousArbitraryStartSpanExactRunFile, soleTorrentAliasFullSeasonRangeCompilationSingleVideoFile, colonSubtitleOwnExactRunFile, ownTitleExactFolderFullwidthNativeExactRunFile, sequelNativeSeasonTitleExactSpacedPinyinRunFile, standaloneOwnTitleFolderLocalizedEpWordExactRunFile, multiSeasonBareSeasonSubfolderContinuousNativeRunFile, ultraShortTitleNativeAndPremiereYearExactRunFile, franchiseSpinoffVolOrdinalMultiSeasonSxeSubfolderFile, ownNativeTitleFullSpanCompiledSingleVideoFile, standaloneNativeZeroIndexedDeclaredSpanBesideExtrasRunFile, bundledPlusPackSoleExactOwnTitleCompiledShortFeatureFile, standaloneNativeExactFolderAndLeafTitleDashEpRunFile, franchiseYearRangeMultiEditionExactOwnTitleSubfolderRunFile, sequelPrequelCombinedYearRangePackOwnTitledContinuousRunFile, ownTitleDeclaredSpanNativeS01KanjiEpRunFile, parentBdBoxSpTaggedUniqueWordPrefixExactRunFile, sequelCombinedAmpersandSeasonsUnicodeRomanSubfolderFile, multiSeasonFlatFolderNativeSeasonKanjiEpExactRunFile, originalSeriesSameTitleSequelExactCountRunFile, sequelMultiSeasonPrefixedSxeContinuousRunSubfolderFile, standaloneYearAnchoredMultiEditionSingleFileRunSubfolderFile, firstSeasonPreColonHeadDeclaredPartialSpanExactRunFile, sequelAmpersandPrequelPairedTitleContinuousKanjiEpExactRunFile, ownDualScriptTitleCompleteOvaKanjiEpRunFile, equalCountMultiSeasonDeclaredTotalEpRunFile, parentBdBoxSpTaggedZeroIndexedExactExtraRunFile, sequelUniqueEpisodeCountBareTitleDeclaredSpanExactRunFile, sequelContinuousMultiSeasonDeclaredLongSpanS01AbsRunFile, standaloneDualScriptTorrentPostColonSubtitleExactS01RunFile, multiSeasonLocalizedSaisonSubfolderNativeSeasonEpExactRunFile, franchisePackExactNativeTitleSubfolderKanjiEpExactRunFile, franchiseCollectionPostColonSubtitleRomanISubfolderExactRunFile, parentBdBoxSpTaggedMiniExtraPlusOneRunFile, ownTitleMultiEditionPipeAliasPrefixExactRunFile, prequelTvPlusUnairedSpecialsExactSumContinuousBdBoxRunFile, parentMoviePackOwnQualifierExtraFile, ownLiteralTitledSubfolderEpTitleFile, prequelYearPackOwnSubtitleKindExtraFile, ovaChainHeadInstallmentSubtitleFile, listedSequelBundleOwnNumberedSubfolderRunFile, yearTitledSubfolderExactRunFile, seasonSubfolderContinuousSpanRunFile, numberedExtraSubseriesCollectionFile, compiledEditionOfParentOvaSingleFeatureFile, standaloneTitlePlusAnimeSuffixFile, standaloneColonShortStorySingleVideoFile, standaloneAkaParentheticalExactRunFile, gluedDigitExactRunFile, listedCoTitleAliasMatch, franchiseMoviePackYearSubtitleFile, coTitleExactExtraRunFile, parentAltHeadUniqueSubtitleExtraRunFile, numberedMovieUniqueSubtitleSingleVideoFile, solePrequelTvOvaExactRunFile, franchiseCollectionSeasonOneRunFile, sequelTvEpisode0OvaFile, prequelPlusOwnSubtitleOvaRunFile, parentPackOwnExtraSubfolderWithSequelRunFile, parentMoviePackRootSubtitleSpecialFile, franchisePackAlternativeTvTitleSoleMovieFile, parentPackExtraWordSubfolderRunFile, partNumberedMovieSeriesFile, parentPackSubtitleSpecialsSubfolderRunFile, franchiseSeasonExtrasOwnStemRunFile, franchisePackParentAndOwnWordBonusRunFile, franchiseMovieVerbatimSubtitleSingleVideoFile, parentPackOwnQualifierPreColonExtraFile, parentTitledMovieListingOwnTitleSingleVideoFile, numberedFranchiseMovieSubtitleSingleVideoFile, ovaChainSeasonPackContiguousRunFile, parentPackPlusBonusOwnLiteralExtraFile, parentPackFranchiseHeadOwnSubtitleExtraFile, prequelBarePackOwnLiteralSubfolderRunFile, franchiseMoviePackExactOwnTitleYearSpecialFile, multiEpSpecialExactOwnSynonymSingleVideoFile, arcRangeNamedSubfolderOwnSubtitleRunFile, parentPackPlusOneLabeledSpecialFile, parentPackSoleCompiledPluralPictureDramasFile, franchisePackOvaSubfolderPrequelPairSequelExtraFile, parentPackSpecialSlotRunFile, containsEarlierOvaCompleteEditionFile, parentPackOwnLiteralSubfolderRunFile, parentMovieExtrasOwnSubtitleSpecialFile, franchisePackOwnSubtitleSpecialSingleVideoFile, sequelNumberedExtraExactCountPackFile, parentMovieOrdinalShortInFranchisePackFile, franchisePackParentMovieSpecialsSubfolderRunFile, parentPackShortSpecialsPrefixInExtrasSubfolderFile, parentPackSlotOneEpisodeZeroSpecialsFile, parentPackMidLengthExtrasSliceFile, parentPackBonusBracketedOwnTitleSingleVideoFile, prequelSequelBridgeExactOwnSubtitleNumberedFile, franchisePackParentOvaSubfolderExactSpecialsFile, franchisePackNumberedOwnOvaTitleFile, parentPackExtrasSubfolderDistinctiveOwnWordsFile, prequelPackCountedOnSpTagRunFile, parenGlossCollapsedSeasonPackFile, movieParentExtrasOwnDistinctiveTokenFile, franchisePackSeasonOrdinalContinuousExtrasSubfolderRunFile, parentSubfolderCountedOnKindRunFile, moviePrologueFolderSharedProperNounFile, franchiseExtrasSubfolderVerbatimOwnSuffixFile, moviePairedShortsFolderByMovieOrdinalFile, parentExtrasDedicatedPartRunSubfolderFile, parentBdRemuxOwnSubtitleSubfolderRunFile, prequelDiscPackCodedExFile, franchiseSubseriesSubfolderUniqueSubtitleWordsFile, anthologyYearSubfolderOwnEpisodeSubtitlesFile, prequelNamedPackOwnLiteralSubfolderRunFile, franchiseSpecialsSubfolderWordBagOwnSubtitleFile, parentBonusCompiledSubtitleSeasonDisambiguatedFile, parentSpecialBonusOmakeFlashSingleVideoFile, parentOnaSpecialsSubfolderCountedOnRunFile, franchiseOvaSubfolderUniqueOwnEpisodeWordsFile, sequelTvSpecialsSubfolderOwnSubtitleFile, parentSpecialsFolderVerbatimOwnSubtitleFile, parentSpecialCompiledOwnStemSpecialSingleVideoFile, parentSpecialsDedicatedPackEpisodeTitleOwnFile, parentBonusOwnEpisodeTitleSeasonDisambiguatedFile, franchisePackOvaSubfolderExactCountQualifierFile, ownLiteralExactCountOnaInMixedBundleFile, mappedSeasonSubfolderTitledAbsOffsetFile, standaloneExactCountOvaPackFile, standaloneExtraSubfolderRunFile, standaloneSeasonZeroRunFile, uniqueCountNamedExtraSubfolderFile, uniqueOwnLiteralTitleVideo, wordsNameExtraKind, yearDisambiguatedTwoEpOvaPackFile, isDeliveryVideoPath as isVideoFilePath, namesFranchise, normalizedInfoHash, ownRunSliceFolder, ownSeasonChainFileIndex, ownTitleSeasonNamed, packNumberingOffsets, partSeason, pathNamesOwnExtraKind, releasePublishedAt, seadexProvenFileIndex, parentSlotFileIndex, ownTitledPartFileIndex, seasonalTargetIsExtra, torrentRootFolder, unsettledFolder, verifyBenchmarkCandidate, verifyBenchmarkTorrentManifest, verifySeasonalRuntimeFileMapping } from './benchmarkVerifier.js'
import { hashProvenFileIndex } from './releaseIndexProof.js'
import { seasonPartPriorEpisodes } from './aliasOwnership.js'

/**
 * The key's number within its season for a later part ani.zip maps no slot for: the earlier part's count on (`seasonPartPriorEpisodes`:
 * `S02E11` for Record of Ragnarok II Part 2's key 1 after the 10-episode Part 1), else null.
 * @param {any} target
 */
const partSeasonKey = (target) => {
  const prior = target ? seasonPartPriorEpisodes(target) : null
  return prior && Number(target?.nextEpisode) > 0 ? prior + Number(target.nextEpisode) : null
}
import { readCatalogReference } from './catalogReference.js'
import { ownerStatedSeasonFor } from './catalogAliases.js'

export const SEASONAL_DELIVERY_PLAN_VERSION = 'seasonal-delivery-plan-v8'
const TORRENTIO_FILE_HINT_SOURCE = 'torrentio'
const fileName = (file) => String(file?.path || file?.name || '')
const filesOf = (manifest) => Array.isArray(manifest) ? manifest : (manifest?.files || [])

/**
 * Keep only concrete, zero-based torrent-file indexes. In particular, `Number(null) === 0`
 * must never turn a missing provider field into an instruction to download the first file.
 * @param {unknown} values
 * @returns {number[]}
 */
function normalizedFileIndex (value) {
  if (value == null || (typeof value === 'string' && !value.trim())) return null
  const index = Number(value)
  return Number.isInteger(index) && index >= 0 ? index : null
}

function normalizedFilePath (value) {
  if (value == null) return ''
  return String(value)
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.{1,2}\/+/, '')
    .replace(/\/{2,}/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .toLocaleLowerCase()
}

/**
 * A numeric Torrentio `fileIdx` is ambiguous: the public contract calls it an index of a
 * video file, while a torrent manifest also has non-video files. Only a matching inner path
 * tells us which coordinate system was actually used. Keep pathless hints for audit
 * transparency, but never turn one into a file selection.
 *
 * @param {unknown} values
 * @returns {Array<{ index: number, path: string, source: 'torrentio' }>}
 */
export function normalizeFileIndexHints (values) {
  if (!Array.isArray(values)) return []
  const result = []
  const seen = new Set()
  for (const raw of values) {
    if (!raw || typeof raw !== 'object') continue
    const source = String(raw.source || raw.fileIdxSource || '').trim().toLowerCase()
    const index = normalizedFileIndex(raw.index ?? raw.fileIdx)
    if (source !== TORRENTIO_FILE_HINT_SOURCE || index == null) continue
    const path = String(raw.path ?? raw.fileIdxPath ?? '').trim()
    const key = `${source}\u0000${index}\u0000${normalizedFilePath(path)}`
    if (!seen.has(key)) {
      seen.add(key)
      result.push({ index, path, source: TORRENTIO_FILE_HINT_SOURCE })
    }
  }
  return result
}

/**
 * The only current provider whose result contract gives a file index is Torrentio. Keep the
 * source check here so enqueue, the audit harness, and report replay cannot accidentally
 * treat an unrelated numeric field as a trusted delivery instruction. `host` is accepted
 * for ledgers written before `fileIdxSource` was added.
 *
 * @param {any} candidate
 * @returns {Array<{ index: number, path: string, source: 'torrentio' }>}
 */
export function deliveryFileIndexHintsForCandidate (candidate) {
  const source = String(candidate?.fileIdxSource || candidate?.host || '').trim().toLowerCase()
  // Two resolver responses for the same hash but different requested file paths are not a
  // consensus. Picking either would make the later query silently decide the user's file.
  if (source !== TORRENTIO_FILE_HINT_SOURCE || (Array.isArray(candidate?.fileIdxConflict) && candidate.fileIdxConflict.length)) return []
  return normalizeFileIndexHints([{
    index: candidate?.fileIdx,
    path: candidate?.fileIdxPath,
    source
  }])
}

/**
 * An info hash identifies a swarm, never an AniList entry.  A target reference is therefore
 * carried independently through staging so a completed file can only be associated with the
 * exact entry/episode that requested it.  Episode zero remains structurally valid for callers
 * that represent specials that way, although ordinary delivery requests are positive.
 *
 * @param {unknown} value
 * @returns {{ targetMediaId: number, targetEpisode: number } | null}
 */
export function normalizeSeasonalTargetReference (value) {
  const mediaId = Number(value?.targetMediaId ?? value?.mediaId ?? value?.anilistId)
  const episode = Number(value?.targetEpisode ?? value?.episode ?? value?.nextEpisode)
  if (!Number.isInteger(mediaId) || mediaId <= 0 || !Number.isInteger(episode) || episode < 0) return null
  return { targetMediaId: mediaId, targetEpisode: episode }
}

/**
 * The episode numbers a stage asks for: 0 is one (a prologue, a `- 00`), a missing value is not.
 * @param {unknown} episodes
 * @returns {number[]}
 */
function stagedEpisodeNumbers (episodes) {
  return [...new Set((Array.isArray(episodes) ? episodes : []).filter((e) => e != null && e !== '').map(Number)
    .filter((episode) => Number.isInteger(episode) && episode >= 0))]
}

function runtimeProofString (value, limit = 500) {
  const text = String(value || '').trim()
  return text ? text.slice(0, limit) : ''
}

function runtimeProofStrings (value, limit = 32) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const out = []
  for (const raw of value) {
    const text = runtimeProofString(raw)
    const key = text.toLocaleLowerCase()
    if (!text || seen.has(key)) continue
    seen.add(key)
    out.push(text)
    if (out.length >= limit) break
  }
  return out
}

function runtimeProofNumber (value, min = 0) {
  if (value == null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= min ? number : null
}

const RUNTIME_PROOF_RELATED_LIMIT = 32
// Relations the worker's file mapping reads structurally: prequelContinuousPackMapping needs the one serial PREQUEL (and every serial
// SEQUEL, which makes the pack ambiguous), and the manifest verifier reads PARENT (and PREQUEL / SEQUEL) as the target's own series. A
// snapshot that dropped one past the cap would judge a file in the worker differently from how inspection judged it on the full target.
const RUNTIME_PROOF_STRUCTURAL_RELATIONS = new Set(['PREQUEL', 'SEQUEL', 'PARENT'])

/**
 * Normalized related titles for the runtime-proof snapshot, in the target's own order.
 * PREQUEL / SEQUEL / PARENT relations are always kept; the other relations fill whatever
 * room is left under the 32-entry cap. Idempotent, so re-normalizing a snapshot keeps it.
 */
function runtimeProofRelatedTitles (value) {
  const all = normalizedRuntimeProofRelatedTitles(value)
  const structural = all.filter((row) => RUNTIME_PROOF_STRUCTURAL_RELATIONS.has(row.relationType)).length
  let room = Math.max(0, RUNTIME_PROOF_RELATED_LIMIT - structural)
  return all.filter((row) => {
    if (RUNTIME_PROOF_STRUCTURAL_RELATIONS.has(row.relationType)) return true
    if (room <= 0) return false
    room--
    return true
  })
}

function normalizedRuntimeProofRelatedTitles (value) {
  if (!Array.isArray(value)) return []
  const out = []
  const seen = new Set()
  for (const raw of value) {
    const id = Number(raw?.id)
    const titles = runtimeProofStrings(raw?.titles, 16)
    const format = runtimeProofString(raw?.format, 40).toUpperCase()
    const relationType = runtimeProofString(raw?.relationType, 40).toUpperCase()
    const episodes = runtimeProofNumber(raw?.episodes, 1)
    const year = runtimeProofNumber(raw?.year, 1900)
    const premiered = runtimeProofNumber(raw?.premiered, 19000100)
    const key = `${Number.isInteger(id) && id > 0 ? id : ''}\u0000${titles.map((title) => title.toLocaleLowerCase()).join('\u0001')}`
    if (!titles.length || seen.has(key)) continue
    seen.add(key)
    out.push({ ...(Number.isInteger(id) && id > 0 ? { id } : {}), titles,
      ...(['TV', 'TV_SHORT', 'MOVIE', 'SPECIAL', 'OVA', 'ONA', 'MUSIC'].includes(format) ? { format } : {}),
      ...(['SEQUEL', 'PREQUEL', 'PARENT', 'ALTERNATIVE', 'SIDE_STORY', 'SPIN_OFF', 'OTHER'].includes(relationType)
        ? { relationType } : {}),
      ...(Number.isInteger(episodes) && episodes <= 1000 ? { episodes } : {}),
      ...(Number.isInteger(year) && year <= 2200 ? { year } : {}),
      ...(Number.isInteger(premiered) && premiered <= 22001231 ? { premiered } : {}) })
  }
  return out
}

const RUNTIME_PROOF_ALIAS_OWNER_LIMIT = 256

const runtimeProofInstant = (value) => {
  const ms = Date.parse(runtimeProofString(value, 40))
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null
}

/**
 * The target's calendar facts for the runtime-proof snapshot (`airedAt`, `episodeAirDate`,
 * `followingAirDate`, `startAirDate`, `mappedSeason`, `sceneNumbering`, `episodeTitles`, `weeklyRelease`): the worker's file oracle checks the release's
 * publication date, TVDB numbering and episode titles against them as the renderer's did. Idempotent.
 */
function runtimeProofCalendar (target) {
  const out = {}
  // AniList's broadcast instant for the episode (epoch ms), read before the ani.zip date.
  const airedAt = runtimeProofNumber(target?.airedAt, 1)
  if (Number.isFinite(airedAt) && airedAt < 1e14) out.airedAt = airedAt
  for (const key of ['episodeAirDate', 'followingAirDate', 'startAirDate']) {
    const instant = runtimeProofInstant(target?.[key])
    if (instant) out[key] = instant
  }
  const mappedSeason = runtimeProofNumber(target?.mappedSeason, 1)
  if (Number.isInteger(mappedSeason) && mappedSeason <= 100) out.mappedSeason = mappedSeason
  const scene = target?.sceneNumbering
  // Season 0: a key TVDB files as a special, whose AniList number TVDB gives a later key.
  const season = runtimeProofNumber(scene?.season, 0)
  const episode = runtimeProofNumber(scene?.episode, 1)
  if (Number.isInteger(season) && season <= 100 && Number.isInteger(episode) && episode <= 100000) {
    const key = runtimeProofNumber(scene?.sameNumberKey, 1)
    const sameSeason = runtimeProofNumber(scene?.sameNumberSeason, 1)
    out.sceneNumbering = { season, episode,
      sameNumberKey: Number.isInteger(key) && key <= 100000 ? key : null,
      sameNumberSeason: Number.isInteger(sameSeason) && sameSeason <= 100 ? sameSeason : null,
      sameNumberAirDate: runtimeProofInstant(scene?.sameNumberAirDate),
      // An unknown shift reads as a merge, where neither numbering alone proves the episode.
      shift: ['special', 'beyond', 'counted', 'drift'].includes(scene?.shift) ? scene.shift : 'merge' }
  }
  // Folded titles: letters and digits only.
  const titles = (list) => runtimeProofStrings(list, 512).filter((title) => /^[a-z0-9]{1,200}$/.test(title))
  if (target?.episodeTitles) {
    const extras = (Array.isArray(target.episodeTitles.extras) ? target.episodeTitles.extras : []).filter((n) => Number.isInteger(n) && n > 0 && n <= 1000).slice(0, 200)
    out.episodeTitles = { own: titles(target.episodeTitles.own), other: titles(target.episodeTitles.other),
      ...(['segments', 'parts'].includes(target.episodeTitles.split) ? { split: target.episodeTitles.split } : {}), ...(extras.length ? { extras } : {}),
      ...(Number.isInteger(target.episodeTitles.through) && target.episodeTitles.through > 0 && target.episodeTitles.through <= 100000 ? { through: target.episodeTitles.through } : {}),
      ...(Number.isInteger(target.episodeTitles.unplaced) && target.episodeTitles.unplaced > 0 && target.episodeTitles.unplaced <= 1000 ? { unplaced: target.episodeTitles.unplaced } : {}),
      // The regular keys TVDB files as specials (`skippedRunOffset`): the worker solves a disc pack's numbering from the same list.
      ...(Array.isArray(target.episodeTitles.skipped) && target.episodeTitles.skipped.length && target.episodeTitles.skipped.length <= 200 &&
        target.episodeTitles.skipped.every((n) => Number.isInteger(n) && n > 0 && n <= 100000) ? { skipped: [...target.episodeTitles.skipped] } : {}),
      // Several keys to one broadcast episode (`perFileRunOffset`).
      // One read from the copy's own measured lengths (`measuredPerFile`) carries its mark and may have no season.
      ...((() => {
        const fact = target.episodeTitles.perFile
        const whole = (n) => Number.isInteger(n) && n > 0 && n <= 100000
        if (!fact || !whole(fact.k) || !whole(fact.files) || !(whole(fact.season) || fact.measured === true)) return {}
        return { perFile: { k: fact.k, files: fact.files, season: whole(fact.season) ? fact.season : null, ...(fact.measured === true ? { measured: true } : {}) } }
      })()),
      // The neighbouring keys' titles (`titledRunOffset`).
      ...((() => {
        const near = Object.fromEntries([-1, 1].map((step) => [step, titles(target.episodeTitles.near?.[step]).slice(0, 8)]).filter(([, list]) => list.length))
        return Object.keys(near).length ? { near } : {}
      })()) }
    // Where the extra stands among its parent's AniDB specials (`parentSpecialPlace`): the worker reads the same place file.
    const place = target.episodeTitles.parentSpecialPlace
    const at = runtimeProofNumber(place?.place, 1)
    const count = runtimeProofNumber(place?.count, 1)
    const parentAnilistId = runtimeProofNumber(place?.parentAnilistId, 1)
    const season = runtimeProofNumber(place?.season, 1)
    if (Number.isInteger(at) && Number.isInteger(count) && at <= count && count <= 200 && Number.isSafeInteger(parentAnilistId)) {
      out.episodeTitles.parentSpecialPlace = { parentAnilistId, place: at, count, season: Number.isInteger(season) && season <= 100 ? season : null }
    }
  }
  const until = runtimeProofInstant(target?.weeklyRelease?.until)
  const weeklyNumbers = (list) => (Array.isArray(list) ? list : []).filter((n) => Number.isInteger(n) && n > 0 && n <= 100000).slice(0, 3)
  const later = weeklyNumbers(target?.weeklyRelease?.later)
  const earlier = weeklyNumbers(target?.weeklyRelease?.earlier)
  if (until) out.weeklyRelease = { numbers: weeklyNumbers(target.weeklyRelease.numbers), until, ...(later.length ? { later } : {}), ...(earlier.length ? { earlier } : {}) }
  return out
}

/**
 * The target's alias-ownership ledger rows (`aliasOwners`) for the runtime-proof snapshot.
 * The renderer judges a manifest with them, so the worker's file oracle must too: without
 * them a name another work answers to would verify there while it stays unproven here.
 * Only the fields `competingOwners` reads survive; malformed rows are dropped.
 */
function runtimeProofAliasOwners (value) {
  if (!Array.isArray(value)) return []
  const out = []
  for (const raw of value) {
    const key = runtimeProofString(raw?.key, 300)
    const id = Number(raw?.id)
    if (!/^[^|]+\|\d{1,2}\|\d{1,2}$/.test(key) || !Number.isSafeInteger(id) || id <= 0) continue
    const episodes = runtimeProofNumber(raw?.episodes, 1)
    const year = runtimeProofNumber(raw?.year, 1900)
    const premiered = runtimeProofNumber(raw?.premiered, 19000100)
    const format = runtimeProofString(raw?.format, 40).toUpperCase()
    const spellings = runtimeProofStrings(raw?.spellings, 8).filter((spelling) => /^\d{1,2}(?:~[^~\s]{1,8})?f?$/u.test(spelling))
    // How far a serial owner's numbering runs (`reach`, null when unknown) and the sequels it
    // runs through (`chain`): without them the worker would read a known chain as unknown.
    const reach = runtimeProofNumber(raw?.reach, 1)
    const chain = Array.isArray(raw?.chain)
      ? raw.chain.map(Number).filter((value) => Number.isSafeInteger(value) && value > 0).slice(0, 16)
      : null
    out.push({ key, id,
      episodes: Number.isInteger(episodes) && episodes <= 100000 ? episodes : null,
      year: Number.isInteger(year) && year <= 2200 ? year : null,
      ...(Number.isInteger(premiered) && premiered <= 22001231 ? { premiered } : {}),
      format: ['TV', 'TV_SHORT', 'MOVIE', 'SPECIAL', 'OVA', 'ONA', 'MUSIC'].includes(format) ? format : null,
      spellings: spellings.length ? spellings : ['0'],
      ...(raw && 'reach' in raw ? { reach: Number.isInteger(reach) && reach <= 100000 ? reach : null } : {}),
      ...(chain ? { chain } : {}),
      ...(raw?.main === true ? { main: true } : {}),
      ...(raw?.later === true ? { later: true } : {}),
      ...(raw && 'native' in raw ? { native: raw.native ? runtimeProofString(raw.native, 200) : null } : {}) })
    if (out.length >= RUNTIME_PROOF_ALIAS_OWNER_LIMIT) break
  }
  return out
}

// A file's name without its folder, extension and bracketed tags: `Show - 05 - Clean ED` of `[Grp] Show - 05 - Clean ED [1080p].mkv`.
const nameCoreOf = (path) => String(path).split(/[\/]/).pop().replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ')
  .replace(/\[[^\]]*\]|\([^)]*\)|【[^】]*】/g, ' ').replace(/\s+/g, ' ').trim()
// Kept per name (a function of the string alone): twinTail reads every sibling's core for every file, so a pack's file selection read
// each name's core once per other file (a 15.7 s single piece of a judge on a big film pack, release index a3 copy 2026-11-07).
const nameCoreCache = new Map()
const nameCore = (path) => {
  const key = String(path || '')
  let core = nameCoreCache.get(key)
  if (core === undefined) { if (nameCoreCache.size >= 50000) nameCoreCache.clear(); core = nameCoreOf(key); nameCoreCache.set(key, core) }
  return core
}

/**
 * Whether a file is a sibling's name with words set off after it (`Show - 05 - Clean ED`, `Show - Making Of` beside `Show - 05`,
 * `Show`): that sibling's bonus cut, never the episode or film itself. A version mark (`05v2`) or a range (`05-06`) adds no words.
 * @param {string} path
 * @param {string[]} siblings
 */
function plainTwinTail (path, siblings) {
  return twinTail(path, siblings) != null
}

/** The words a file's name sets off after a sibling's whole name (`Clean ED` of `Show - 05 - Clean ED` beside `Show - 05`), else null. */
function twinTail (path, siblings) {
  const core = nameCore(path)
  for (const other of siblings) {
    const base = nameCore(other)
    const rest = core.slice(base.length)
    if (!!base && base !== core && core.startsWith(base) && /^\s*[-–—~:.]?\s*\p{L}/u.test(rest) && (rest.match(/\p{L}/gu) || []).length >= 2) return rest
  }
  return null
}

/**
 * Freeze the small evidence surface the runtime file oracle needs.  A target lives in the
 * renderer, while WebTorrent lives in another window and can outlast a search turn; carrying
 * a normalized snapshot prevents a later cache refresh from silently changing the identity
 * that a completed file is credited to.  This is evidence, not a user-visible metadata cache.
 *
 * @param {import('./types.js').GrabTarget | any} target
 * @param {{ title?: string, infoHash?: string, guid?: string, groupListing?: string[] } | any} candidate
 * @returns {{ candidate: { title: string, infoHash: string, groupListing?: string[] }, target: Record<string, any> } | null}
 */
export function seasonalRuntimeProofForCandidate (target, candidate) {
  const reference = normalizeSeasonalTargetReference(target)
  const title = runtimeProofString(candidate?.title)
  const infoHash = normalizedInfoHash(candidate?.infoHash)
  if (!reference || !title || !infoHash) return null

  const snapshot = {
    anilistId: reference.targetMediaId,
    ...(Number.isSafeInteger(target?.idMal) && target.idMal > 0 ? { idMal: target.idMal } : {}),
    ...(Number.isSafeInteger(target?.anidbAid) && target.anidbAid > 0 ? { anidbAid: target.anidbAid } : {}),
    ...(Number.isSafeInteger(target?.anidbEid) && target.anidbEid > 0 ? { anidbEid: target.anidbEid } : {}),
    nextEpisode: reference.targetEpisode,
    titles: runtimeProofStrings(target?.titles),
    rawSearchTitles: runtimeProofStrings(target?.rawSearchTitles),
    nativeTitles: runtimeProofStrings(target?.nativeTitles),
    relatedTitles: runtimeProofRelatedTitles(target?.relatedTitles),
    ...(Array.isArray(target?.aliasOwners) ? { aliasOwners: runtimeProofAliasOwners(target.aliasOwners) } : {}),
    ...(runtimeProofString(target?.format, 40) ? { format: runtimeProofString(target.format, 40).toUpperCase() } : {}),
    ...([['episodes', 0], ['latestAired', 0], ['seasonHint', 1], ['extrasParentSeasonHint', 1], ['mappedEpisode', 1], ['absoluteEpisode', 1], ['chainEpisodes', 1], ['tvSlotEpisode', 1], ['year', 0], ['partHint', 1], ['episodeOffset', -1000000]]
      .flatMap(([key, min]) => {
        const number = runtimeProofNumber(target?.[key], Number(min))
        return number == null ? [] : [[key, number]]
      })
      .reduce((out, [key, value]) => ({ ...out, [key]: value }), {})),
    ...(target?.episodeNumbering === 'seasonal' || target?.episodeNumbering === 'absolute' || target?.episodeNumbering === 'offset'
      ? { episodeNumbering: target.episodeNumbering }
      : {}),
    // The calendar facts the file oracle checks a publication date against.
    ...runtimeProofCalendar(target)
  }
  const guid = runtimeProofString(candidate?.guid)
  const published = runtimeProofString(candidate?.pubDate || candidate?.date, 100)
  const publishedAt = Number.isFinite(Date.parse(published)) ? new Date(published).toISOString() : null
  const groupListing = runtimeProofStrings(candidate?.groupListing, 12)
  return { candidate: { title, infoHash, ...(guid ? { guid } : {}),
    ...(publishedAt ? { date: publishedAt } : {}), ...(groupListing.length ? { groupListing } : {}) }, target: snapshot }
}

/**
 * Re-sanitize a proof after it crosses the preload/MessagePort boundary.  The expected
 * target reference comes from the same delivery intent, so a malformed or cross-target proof
 * can degrade liveness but can never attach a completed file to a different episode.
 *
 * @param {unknown} value
 * @param {unknown} [expectedTarget]
 * @returns {ReturnType<typeof seasonalRuntimeProofForCandidate>}
 */
export function normalizeSeasonalRuntimeProof (value, expectedTarget) {
  if (!value || typeof value !== 'object') return null
  const target = value.target
  const actual = normalizeSeasonalTargetReference(target)
  const expected = expectedTarget == null ? null : normalizeSeasonalTargetReference(expectedTarget)
  if (!actual || (expected && (actual.targetMediaId !== expected.targetMediaId || actual.targetEpisode !== expected.targetEpisode))) return null
  return seasonalRuntimeProofForCandidate(target, value.candidate)
}

/**
 * Build the file-selection intent for a release selected for a seasonal target.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {string} releaseTitle
 * @param {{ format?: string | null, resolvedEpisode?: number | null, fileIndexHints?: Array<{ index: number, path?: string, source?: string }> }} [opts]
 * @returns {{ version: string, wantedEpisodes: number[], extrasTarget: boolean, extrasKind: string | null, seasonHint?: number, fileIndexHints?: Array<{ index: number, path: string, source: 'torrentio' }> }}
 */
export function seasonalDeliveryPlan (target, releaseTitle, opts = {}) {
  const packRange = installmentAbsoluteRange({
    installment: target?.absoluteEpisode,
    episodesPerInstallment: target?.episodes ?? target?.latestAired,
    span: releaseEpisodeSpan(releaseTitle || ''),
    format: target?.format
  })
  const nextEpisode = Number(target?.nextEpisode)
  const resolvedEpisode = Number(opts?.resolvedEpisode)
  const inRun = packRange && Number.isFinite(nextEpisode)
    ? packRange.lo + Math.max(0, nextEpisode - 1)
    : null
  // Episode 0 asked for (a prologue, a `- 00` picked by hand) is the file numbered 0, never no episode: an empty list stages
  // no intent and the worker takes the whole torrent. Only a stated 0 counts (`Number(null)` is 0 too).
  const wantedEpisodes = zeroEpisodeTarget(target)
    ? [0]
    : inRun != null && inRun <= packRange?.hi
    ? [inRun]
    // The picker already resolved this release against one concrete allowed number. Carry it
    // into delivery rather than selecting every alternative (seasonal 01 + mapped 13) from a
    // mixed pack. This is what keeps a split-cour selection from downloading its sibling too.
    : Number.isFinite(resolvedEpisode) && resolvedEpisode > 0
      ? [resolvedEpisode]
    // `mappedEpisode` is the season-continuous number from ani.zip (a Part 2 entry's episode 1 is often file 13). The resolver already
    // accepts it; omitting it here made a correctly matched release fall through to whole-pack selection at delivery.
    // A later part's number within its season, the earlier part's count on, where ani.zip maps none (`seasonPartPriorEpisodes`, as the
    // resolver and the verifier read it: `[Anime Time] Record Of Ragnarok Season 02 - 11.mkv` for Record of Ragnarok II Part 2's key 1).
    : [target?.nextEpisode, target?.mappedEpisode, target?.absoluteEpisode, target?.tvSlotEpisode, partSeasonKey(target)]
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0)
  const fmt = String(target?.format || opts?.format || '').toUpperCase()
  const extrasTarget = seasonalTargetIsExtra({ ...target, format: fmt })
  const targetSeason = Number(target?.seasonHint)
  const seasonHint = !extrasTarget && Number.isFinite(targetSeason) && targetSeason > 0
    ? targetSeason
    : null
  const fileIndexHints = normalizeFileIndexHints(opts?.fileIndexHints)
  return {
    version: SEASONAL_DELIVERY_PLAN_VERSION,
    wantedEpisodes: [...new Set(wantedEpisodes)],
    extrasTarget,
    extrasKind: extrasTarget ? extrasKindFromTitles(target?.titles || []) : null,
    // A positive filename season is a veto for an ordinary target. It prevents a combined
    // S01/S02 pack from selecting both E01 files merely because their episode numbers match.
    ...(seasonHint != null ? { seasonHint } : {}),
    ...(fileIndexHints.length ? { fileIndexHints } : {})
  }
}

/**
 * Normalize a torrent path once before its directory labels are examined.  A pack root can
 * name many seasons, but a child directory such as `Season 06/` is an ownership claim for
 * the file beneath it.
 *
 * @param {unknown} value
 * @returns {string[]}
 */
function filePathSegments (value) {
  return String(value || '').replace(/\\/g, '/').split('/').map((part) => part.trim()).filter(Boolean)
}

/**
 * The seasons one directory label declares (`explicitSegmentSeasons`), its ordinal labels read first (`Second Season`).
 * Broad labels yield more than one season, neutral rather than assigning all of their files to the first season named.
 * @param {string} value
 * @returns {number[]}
 */
const explicitDirectorySeasons = (value) => explicitSegmentSeasons(normalizeOrdinalSeasonLabels(value))

/**
 * A root which enumerates S01 through S09 is intentionally neutral.  Any directory with a
 * single, different season is not: it tells us exactly where that file lives.
 *
 * @param {string} path
 * @param {number | null | undefined} seasonHint
 */
function pathClaimsOtherSeason (path, seasonHint) {
  const wantedSeason = Number(seasonHint)
  if (!Number.isFinite(wantedSeason) || wantedSeason <= 0) return false
  return filePathSegments(path).slice(0, -1).some((segment) => {
    const seasons = explicitDirectorySeasons(segment)
    return seasons.length === 1 && seasons[0] !== wantedSeason
  })
}

/**
 * Keep the ordinary-TV selector out of dedicated credits and films.  This is directory
 * scoped on purpose: `Movie` or `ED` in an episode title is not enough to discard a real
 * episode, while `Movies/` or `OP And ED (2009)/` is a concrete package partition.
 *
 * @param {string} path
 */
function pathIsDedicatedNonEpisodeContent (path, targetTitles = []) {
  return unownedFolders(path, targetTitles).some((segment) =>
    /^(?:movies?|films?)(?:\s*[-–—:]?\s*0*\d{1,3})?$/i.test(segment) ||
    /^(?:\d{1,3}\s*)?(?:op|opening|ed|ending)(?:\s*\([^)]*\))?$/i.test(segment) ||
    /^(?:op|opening)\s*(?:and|&)\s*(?:ed|ending)(?:\s*\([^)]*\))?$/i.test(segment)
  )
}

const unownedFoldersTitleCache = new WeakMap()

/** A path's folders, those named as one of `targetTitles` set aside. */
function unownedFolders (path, targetTitles) {
  let owned
  if (Array.isArray(targetTitles)) {
    const hit = unownedFoldersTitleCache.get(targetTitles)
    if (hit && hit.len === targetTitles.length && targetTitles.every((t, i) => t === hit.snap[i])) {
      owned = hit.set
    } else {
      owned = new Set(targetTitles.map(title => String(title).trim().toLowerCase()))
      unownedFoldersTitleCache.set(targetTitles, { len: targetTitles.length, snap: targetTitles.slice(), set: owned })
    }
  } else {
    owned = new Set()
  }
  return filePathSegments(path).slice(0, -1).filter(segment => !owned.has(segment.toLowerCase()))
}

function pathIsDedicatedCredits (path, targetTitles = []) {
  return unownedFolders(path, targetTitles).some(segment => /^(?:nc|ncop|nced|op|ed)(?:\s*[+&]\s*(?:ncop|nced|op|ed))?$/i.test(segment))
}

function pathIsSupplementaryContent (path, targetTitles = []) {
  const parts = filePathSegments(path)
  const basename = parts.at(-1) || ''
  const readable = basename.replace(/_/g, ' ')
  const numberedSupplement = /\b(extras?|omake|picture[ .-]+drama)\s*[-#]?\s*\d{1,3}(?=$|[\s.[(-])/i.exec(readable)
  if (numberedSupplement) {
    const marker = numberedSupplement[1].toLowerCase().replace(/[ .-]+/g, ' ').replace(/^extras$/, 'extra')
    const owned = targetTitles.some(title => {
      const text = String(title).toLowerCase().replace(/[_.-]+/g, ' ')
      return marker === 'extra' ? /\bextras?\b/.test(text) : text.includes(marker)
    })
    // A supplement label before its number identifies the content. If an ordinary
    // episode number already precedes it, the words may belong to the subtitle.
    if (!owned && !/\s[-–—]\s*\d{1,3}\s*[-–—]/.test(readable.slice(0, numberedSupplement.index))) return true
  }
  const ownsInterview = targetTitles.some(title => /\binterviews?\b/i.test(String(title)))
  // A numbered interview is bonus material; "Show - 01 - The Interview" is
  // an episode title. Do not infer this from an arbitrary mid-title word.
  if (!ownsInterview && (parts.slice(0, -1).some(part => /^(?:(?:cast|staff|english|japanese)[\s._-]+)?interviews?$/i.test(part)) ||
      /(?:^|[\s._-])interviews?[\s._-]+\d{1,3}(?=$|[\s._[(-])/i.test(basename))) return true
  // Re-edits have their own numbering. Dedicated partitions identify that cut
  // without guessing from an ordinary episode's subtitle or encode tags.
  const alternateCut = /^(?:director['’]?s?[\s._-]+cut|re[\s._-]*edit(?:ed)?|shin[\s._-]+henshuu?[\s._-]*ban)$/i
  const ownsCut = targetTitles.some(title => /\b(?:director['’]?s?[\s._-]+cut|re[\s._-]*edit(?:ed)?|shin[\s._-]+henshuu?[\s._-]*ban)\b/i.test(String(title)))
  return !ownsCut && parts.slice(0, -1).some(part => alternateCut.test(part))
}

/**
 * Whether a file sits in a prologue key's slot by its name: numbered `00` as the run's first (`1x00`, `S01E00`, `Ep00`, `- 00`), or
 * spelling one of the key's own titles (`Prologue`).
 * @param {string} path
 * @param {any} target
 */
function prologueSlotPath (path, target) {
  const base = (filePathSegments(path).at(-1) || '').replace(/[_.]/g, ' ')
  if (/(?:^|[^\dA-Za-z])(?:\d{1,2}x0{1,2}|S\d{1,2}E0{1,2}|EP?\s*0{1,2}|#\s*0{1,2}|[-–—]\s*0{2})(?!\d)/i.test(base)) return true
  const own = (target?.episodeTitles?.own || []).filter((title) => title.length >= 6 && !/^(?:episode|ep)\d+/.test(title))
  const folded = foldAlnum(base)
  return own.some((title) => folded.includes(title))
}

/**
 * A fan re-dub's own file (`Hellsing Ultimate Abridged/…`, `Show - 01 [Fandub].mkv`): a folder or its name carries a derivative
 * marker the target's own names do not claim (`unaccountedDerivativeMarker`). A pack that lists one among its contents
 * (`(OVAs, The Dawn, Abridged)`) is admitted for its other files; these are never selected.
 *
 * @param {string} path
 * @param {string[]} [targetTitles]
 */
function pathIsDerivativeWork (path, targetTitles = []) {
  const titles = targetTitles.length ? targetTitles : ['']
  return filePathSegments(path).some((segment) => unaccountedDerivativeMarker(segment, titles) != null)
}

/** The most videos a film's package may hold for each to be proven on its own (a franchise box is left to its names). */
const MOVIE_PROOF_LIMIT = 40

// A film torrent may include playable menus, trailers and promos. Their dedicated
// directories make them safe to leave deselected; another film at the root does not.
function pathIsDedicatedMovieSupplement (path) {
  const segs = filePathSegments(path)
  const leaf = segs.at(-1) || ''
  if (/\[(?:menu\d*|pv\d*|cm\d*|ncop\d*|nced\d*|trailer\d*|teaser\d*|preview\d*)\]/i.test(leaf)) return true
  if (/(?:^|[\s._(-])(?:trailer|teaser)(?:\s*(?:ch|cn|en|jp|kr|zh|us|uk|hd|sd|\d+))?(?=[\s._()\[\]-]|$)/i.test(leaf.replace(/\.[a-z0-9]{2,4}$/i, ''))) return true
  return segs.slice(0, -1).some(segment =>
    /^(?:menus?(?:\s*(?:\+|&|and)\s*pvs?)?|pvs?(?:\s*[+&]\s*cms?)?|cms?|promos?|trailers?|teasers?|extras?|bonus(?:\s+features?)?|special\s+features?|(?:nc|ncop|nced|op|ed)(?:\s*[+&]\s*(?:ncop|nced|op|ed))?|图集|圖集|画集|畫集|菜单|菜單|花絮|预告|預告|特典(?:映像)?|映像特典|扫描图?|掃描圖?)$/i.test(segment))
}

/**
 * The generic filename parser intentionally accepts a trailing number for loose scene
 * naming.  In `Show - 167 - 100 Against 1`, that tail is part of the episode title, not an
 * assertion that the file is episode one.  A plausible short range remains valid.
 *
 * @param {string} path
 * @param {Set<number>} wanted
 */
function pathHasIncompatibleEpisodeLead (path, wanted) {
  const basename = filePathSegments(path).at(-1) || ''
  const pair = basename.match(/\s[-–—]\s*0*(\d{1,3})(?:v\d+)?\s*[-–—]\s*0*(\d{1,3})(?:v\d+)?(?=\D|$)/i)
  if (!pair) return false
  const first = Number(pair[1])
  const second = Number(pair[2])
  if (!Number.isFinite(first) || !Number.isFinite(second)) return false
  if (second > first && second - first <= 12) {
    for (const episode of wanted) {
      if (episode >= first && episode <= second) return false
    }
  }
  return !wanted.has(first)
}

/**
 * Apply the package-partition vetoes to an already chosen set of file indexes. This is also
 * used for a provider path hint: a path-confirmed hint identifies a file coordinate, but it
 * does not make `Movies/` or `Season 06/` appropriate for a Season 1 request.
 *
 * @param {string[]} names
 * @param {number[]} indexes
 * @param {Array<number | string>} episodes
 * @param {{ extrasTarget?: boolean, seasonHint?: number | null }} [opts]
 * @returns {{ selectedFileIndexes: number[], rejectedFileIndexes: number[] }}
 */
function seasonallySafeFileIndexes (names, indexes, episodes, opts = {}) {
  // `Movies/` is a strong contradiction for S01E01, but it is the expected directory for a movie target. The worker carries a season
  // hint, not a media-format snapshot, so apply package-partition vetoes only where a positive season gives that distinction meaning.
  const seasonScoped = Number.isFinite(Number(opts.seasonHint)) && Number(opts.seasonHint) > 0
  if (opts.extrasTarget) {
    const derivative = indexes.filter((index) => pathIsDerivativeWork(String(names?.[index] || ''), opts.targetTitles))
    return { selectedFileIndexes: indexes.filter((index) => !derivative.includes(index)), rejectedFileIndexes: derivative }
  }
  const wanted = new Set(stagedEpisodeNumbers(episodes))
  const selectedFileIndexes = []
  const rejectedFileIndexes = []
  for (const index of indexes) {
    const path = String(names?.[index] || '')
    if (
      pathIsDerivativeWork(path, opts.targetTitles) ||
      pathIsDedicatedCredits(path, opts.targetTitles) ||
      pathIsSupplementaryContent(path, opts.targetTitles) ||
      (seasonScoped && (pathClaimsOtherSeason(path, opts.seasonHint) ||
        pathIsDedicatedNonEpisodeContent(path, opts.targetTitles) ||
        pathHasIncompatibleEpisodeLead(path, wanted)))
    ) {
      rejectedFileIndexes.push(index)
    } else {
      selectedFileIndexes.push(index)
    }
  }
  return { selectedFileIndexes, rejectedFileIndexes }
}

// The lone extra word a root folder brackets (`(Special)`, `[OVA]`), and the episode runs it states (`(01-147)`, `- 01 ~ 05`, `[1-48]`):
// three digits at most, so a year range is no run.
const ROOT_EXTRA_WORD = /\s*(?:\(\s*(?:OVAs?|OADs?|ONAs?|Specials?|SPs?|Extras?)\s*\)|\[\s*(?:OVAs?|OADs?|ONAs?|Specials?|SPs?|Extras?)\s*\])/gi
const ROOT_EPISODE_RUN = /(?:^|[\s([{_.-])0*(\d{1,3})\s*(?:-|~|–)\s*0*(\d{1,3})(?=$|[\s)\]}_.])/g

/**
 * The paths a series target's file selection reads, its pack's root folder stating the target's own run of episodes with a lone extra
 * word beside it (`[BlueLobster] Toriko (01-147) (Special) [1080p] (Batch)/[BlueLobster] Toriko - 002 [1080p].mkv`): that word lists the
 * pack's contents, and read with the path it made every file an extra's, so no file stated the episode asked for. The word is dropped
 * from the root only when the run holds every episode asked for, ends within the target's count (an ongoing show's is open), and its
 * length is no related extra's episode count (`Kuroshitsuji II - 01 ~ 06 (Specials)` is the 6-episode specials' run, `Tensei shitara
 * Slime Datta Ken - 01 ~ 05 (OAD)` the OADs'). A folder or a file name below the root marking an extra still marks it. An extra's
 * own target, or a root with no such word or run, reads the paths as they are.
 * @param {string[]} names @param {Array<number | string>} episodes @param {{ extrasTarget?: boolean, target?: any }} opts
 */
const ROOT_PLUS_EXTRA = /\s*[+&]\s*(?:OVAs?|OADs?|ONAs?|Specials?|SPs?|Extras?)(?=\s*(?:[[(]|$))/gi

function runRootNames (names, episodes, opts) {
  const target = opts?.target
  if (opts?.extrasTarget || !target || seasonalTargetIsExtra(target)) return names
  const root = torrentRootFolder(names)
  if (!root) return names
  const wanted = (episodes || []).map(Number).filter((episode) => Number.isInteger(episode) && episode > 0)
  const count = Number(target?.episodes)
  if (!root.match(ROOT_EXTRA_WORD) || root.match(ROOT_EXTRA_WORD).length !== 1) {
    // A series/ONA root folder listing bundled extras via `+ SP` / `+ OVA` (`Aru Tabibito no Nikki + SP [480p]`),
    // where direct root videos hold the exact `1..count` plain episode run while extras sit in subfolders (`Specials/`).
    if (count >= 2 && wanted.length > 0 && wanted.every((ep) => ep >= 1 && ep <= count) && ROOT_PLUS_EXTRA.test(root)) {
      const prefix = `${root}/`
      const directVideos = names.filter((n) => n.startsWith(prefix) && !n.slice(prefix.length).includes('/') && isVideoFilePath(n) && !extraMarkedPath(n, target))
      if (directVideos.length === count) {
        const eps = directVideos.map((n) => episodesFromFileName(n.slice(prefix.length), { target }))
        if (eps.every((e) => e.length === 1 && e[0] >= 1 && e[0] <= count) && new Set(eps.map((e) => e[0])).size === count) {
          const bare = root.replace(ROOT_PLUS_EXTRA, '').trim()
          if (bare && bare !== root) return names.map((n) => n.startsWith(prefix) ? `${bare}${n.slice(root.length)}` : n)
        }
      }
    }
    return names
  }
  const extraCounts = new Set(relatedOf(target).filter((relation) => ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(relation)))
    .map((relation) => Number(relation?.episodes)).filter((episodes) => episodes > 0))
  const fits = [...root.matchAll(ROOT_EPISODE_RUN)].some((run) => {
    const lo = Number(run[1])
    const hi = Number(run[2])
    return hi > lo && wanted.length > 0 && wanted.every((episode) => episode >= lo && episode <= hi) &&
      (!(count > 0) || hi <= count) && !extraCounts.has(hi - lo + 1)
  })
  if (!fits) return names
  const bare = root.replace(ROOT_EXTRA_WORD, '')
  return names.map((name) => name.startsWith(`${root}/`) ? `${bare}${name.slice(root.length)}` : name)
}

/**
 * Whether a file of the list other than the one stating the key's TVDB slot (`tvdbSlotRenamed`) carries one of the key's own episode
 * titles (`episodeTitles.own`, folded, 8 letters or more).
 * @param {string[]} names
 * @param {any} target
 */
function ownTitleOnOtherFile (names, target) {
  const own = (target?.episodeTitles?.own || []).map(String).filter((title) => title.length >= 8)
  if (!own.length) return false
  return names.some((name) => {
    const base = String(filePathSegments(name).at(-1) || '').toLowerCase().replace(/[^a-z0-9]+/g, '')
    return own.some((title) => base.includes(title)) && tvdbSlotRenamed(name, target) === name
  })
}

/**
 * Shared, conservative ordinary-TV file selection.  `wantedEpisodeFileIndexes` is rightly
 * permissive for liveness; this extra pass handles a multi-season package where a broad
 * root makes OP/ED clips, movies, and another season all look like E01.  Extras retain the
 * existing dedicated behavior because their numbering namespace is intentionally different.
 *
 * `rejectedFileIndexes` lets the live worker distinguish "no readable episode evidence"
 * (where a whole-pack fallback is still useful) from "the only evidence was contradicting"
 * (where downloading every video would be unsafe).
 *
 * @param {string[]} names
 * @param {Array<number | string>} episodes
 * @param {{ extrasTarget?: boolean, extrasKind?: string | null, seasonHint?: number | null }} [opts]
 * @returns {{ selectedFileIndexes: number[], rejectedFileIndexes: number[] }}
 */
export function seasonalWantedFileSelection (names, episodes, opts = {}) {
  // A file stating a long single entry's key by its TVDB slot (`tvdbSlotRenamed`: `Inuyasha.S02/Inuyasha.S02E14` for key 41) is read,
  // folders and all, in the season the target is asked under; the indexes unchanged.
  // Not where another file of the pack carries the key's own episode title: that pack numbers its seasons otherwise than TVDB (Hamtaro's
  // English dub, one ahead from `S02E31`: key 102 'Office Adventures' is its `S02E49`, its `S02E50` another episode).
  if (opts.target?.tvdbSlot && !opts.extrasTarget) {
    if (ownTitleOnOtherFile(names, opts.target)) opts = { ...opts, target: { ...opts.target, tvdbSlot: undefined } }
    else names = names.map((name) => tvdbSlotRenamed(name, opts.target))
  }
  names = runRootNames(names, episodes, opts)
  // Only video files deliver an episode, and a file marked as the number's extra (`Ep 13 Epilogue`, `EP13 Commentary`) gives way to a
  // plain file stating it; for an extra, the other way round (`OVA/Show OVA - 01` beside the series' `Show - 01`).
  let selected = wantedEpisodeFileIndexes(
    names,
    episodes,
    opts.extrasTarget
      ? {
          extrasTarget: true,
          extrasKind: opts.extrasKind || null,
          target: opts.target,
          seasonHint: Number(opts.seasonHint) > 0
            ? Number(opts.seasonHint)
            : (Number(opts.target?.mappedSeason) >= 1 && Number(opts.target?.episodes) >= 2 ? Number(opts.target.mappedSeason) : null)
        }
      : { seasonHint: opts.seasonHint, target: opts.target }
  ).filter((index) => isVideoFilePath(names[index]) && !pathIsDerivativeWork(names[index], opts.targetTitles) &&
    !(opts.target && seriesRunFileForFilm(names, index, opts.target, opts.packName)))
  const root = torrentRootFolder(names)
  const below = (index) => root ? names[index].slice(root.length + 1) : names[index]
  // A file whose name notes it as something beside its episode (`- 01 (Making)`, `Staff Interview`) gives way to one that
  // does not, an extra's too: when its notes are all that read as the extra's, the plain files stating the number are its
  // episodes, if any are. For an extra, one naming its own kind (`OVA/`, `Show Specials - 01`) then wins, and of those one
  // outside a folder of notes (`Bonus/Show OVA - 01` beside `Show OVA - 01`).
  const noted = (index) => opts.extrasTarget ? extraNotedPath(below(index), opts.target) : (!!opts.target && extraMarkedPath(names[index], opts.target) ? 'name' : null)
  // An extra's file in its parent's pack (more plain-numbered files than the extra has episodes): never one of the parent's plain
  // numbers, only a file the pack marks as the extra's or names by the extra's own name past the run's (`extraParentPack`).
  const parentPack = opts.extrasTarget && opts.target ? extraParentPack(names, below, episodes, opts.target) : null
  if (parentPack) {
    const own = selected.filter((index) => parentPack.marked.has(index) || parentPack.ownNamed(index))
    selected = own.length ? own : parentPack.chosen
  }
  // An extra's files a pack names by its own kind (`OVAs/Bikini Warriors-13..18`), none of them chosen, beside the plain files that read
  // the number (`Bikini Warriors - 01`, the series' first episode): those are another work's. The kind's run numbered on, as many files as
  // the extra has episodes, holds its episode n at its n-th place; any other run names none.
  const kindRun = opts.extrasTarget && !parentPack && opts.target && selected.length
    ? names.flatMap((name, index) => isVideoFilePath(name) && pathNamesOwnExtraKind(below(index), opts.target, opts.extrasKind) &&
      episodesFromFileName(filePathSegments(name).at(-1) || '', { allowContentExtras: true }).length === 1 ? [index] : []) : []
  const rejectedByKind = kindRun.length && !selected.some((index) => kindRun.includes(index)) ? selected : []
  if (rejectedByKind.length) {
    const at = (index) => episodesFromFileName(filePathSegments(names[index]).at(-1) || '', { allowContentExtras: true })[0]
    const run = [...kindRun].sort((a, b) => at(a) - at(b))
    const contiguous = run.length === Number(opts.target.episodes) && run.every((index, i) => at(index) === at(run[0]) + i)
    const wanted = (episodes || []).map(Number)
    selected = contiguous && wanted.length === 1 && run[wanted[0] - 1] != null ? [run[wanted[0] - 1]] : []
    if (!selected.length) return { selectedFileIndexes: [], rejectedFileIndexes: rejectedByKind }
  }
  let plain = selected.filter((index) => noted(index) !== 'name')
  if (opts.extrasTarget && !parentPack && !plain.length && selected.length) {
    plain = wantedEpisodeFileIndexes(names, episodes, {}).filter((index) => isVideoFilePath(names[index]) && noted(index) !== 'name')
  }
  // R205-1: Multi-ep extra (`episodes >= 2`) inside its own pack (not a parent pack) where only unnumbered
  // bonus files carried the kind tag (`(DVDRip OVA) Sound Stage VA`) while the actual episodes are explicitly
  // numbered (`Show ＃1..＃4`) with total distinct numbered episodes not exceeding `target.episodes`: prefer
  // the explicitly numbered file for the wanted episode over unnumbered kind-tagged bonus files.
  if (opts.extrasTarget && !parentPack && opts.target && Number(opts.target.episodes) >= 2 &&
      selected.length && selected.every((index) => episodesFromFileName(names[index], { allowContentExtras: true, target: opts.target }).length === 0)) {
    const explicitPlain = wantedEpisodeFileIndexes(names, episodes, { target: opts.target })
      .filter((index) => isVideoFilePath(names[index]) && noted(index) !== 'name')
    if (explicitPlain.length) {
      const distinctEps = new Set()
      for (const name of names) {
        if (!isVideoFilePath(name)) continue
        for (const ep of episodesFromFileName(name, { target: opts.target })) distinctEps.add(ep)
      }
      if (distinctEps.size > 0 && distinctEps.size <= Number(opts.target.episodes)) {
        plain = explicitPlain
      }
    }
  }
  if (plain.length) selected = plain
  // R207-3: When multiple files in the same release match the wanted episode number, prefer plain episode files
  // over opening/ending credit cuts (`01 OP`, `01 ED`) or unowned `EX` extras (`EX 01` when target titles lack `EX`).
  if (selected.length > 1) {
    const targetHasEx = (opts.target?.titles || opts.target?.rawSearchTitles || []).some((t) => /\bEX\b/i.test(String(t || '')))
    const isCreditOrUnownedEx = (index) => {
      const leaf = (filePathSegments(names[index]).at(-1) || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/[_.]/g, ' ')
      return /\b0*\d{1,3}\s+(?:OP|ED)\d*(?=$|[\s[\](_-])/i.test(leaf) ||
        (!targetHasEx && /\bEX\s*[-#]?\s*0*\d{1,3}(?=$|[\s[\](_-])/i.test(leaf))
    }
    const withoutCreditOrEx = selected.filter((index) => !isCreditOrUnownedEx(index))
    if (withoutCreditOrEx.length && withoutCreditOrEx.length < selected.length) {
      selected = withoutCreditOrEx
    }
  }
  const preferred = opts.extrasTarget ? selected.filter((index) => pathNamesOwnExtraKind(below(index), opts.target, opts.extrasKind)) : []
  if (preferred.length) selected = preferred
  const unfoldered = opts.extrasTarget ? selected.filter((index) => !noted(index)) : []
  if (unfoldered.length) selected = unfoldered
  // So does a file under a folder that leaves its work open (`Bonus/`, `Shorts/`, `Show 2/` beside `Show/`).
  const settled = opts.target && !opts.extrasTarget
    ? selected.filter((index) => unsettledFolder(below(index), opts.target) == null) : selected
  if (settled.length) selected = settled
  if (!selected.length) {
    return { selectedFileIndexes: selected, rejectedFileIndexes: [] }
  }
  if (!opts.extrasTarget && !(Number(opts.seasonHint) > 0)) {
    const seasons = new Set()
    for (const index of selected) {
      const parts = filePathSegments(names[index])
      const filenameSeason = seasonTokenFromReleaseTitle(parts.at(-1) || '')
      if (filenameSeason) seasons.add(filenameSeason)
      for (const part of parts.slice(0, -1)) {
        const stated = explicitDirectorySeasons(part)
        if (stated.length === 1) seasons.add(stated[0])
      }
    }
    // Several E01 files in distinct seasons cannot be resolved by episode alone. Preserve
    // the veto so neither the worker nor benchmark expands this into a whole-pack download.
    if (seasons.size > 1) return { selectedFileIndexes: [], rejectedFileIndexes: selected, seasonTie: selected }
  }
  return seasonallySafeFileIndexes(names, selected, episodes, opts)
}

/**
 * A whole-pack fallback is a liveness tool, never permission to override a contradictory
 * filename/path selection from another target sharing this swarm.
 *
 * @param {Array<{ selectionVetoed?: boolean } | null | undefined>} selections
 */
export function seasonalWholePackFallbackIsSafe (selections) {
  return !(selections || []).some((selection) => !!selection?.selectionVetoed)
}

/** An extra file numbered by its kind alone after the parent's name: `Clannad - S01OVA02`, `Haiyore! Nyaruko-san OVA 1`. */
const PLACE_NUMBERED = /^(.*?)[\s._-]*(?:S(\d{1,2})[\s._-]*)?(?:OVA|OAD|OAV|SP|Specials?)[\s._-]*0*(\d{1,2})(?:v\d)?$/i
const PLACE_KIND_WORD = /(?:^|[^a-z])(?:S\d{1,2})?(?:OVA|OAD|OAV|SP|Specials?)(?:[^a-z]|$)/i
/** A tag group closing a file name (`(BD 1920x1080p AVC FLAC)`, `[A3E1F426]`), or a group's opening it (`[Judas]`). */
const TAG_GROUPS = /^(?:\s*\[[^\]]*\])+|(?:\s*[[(][^\])]*[\])])+\s*$/g

/**
 * The one file a one-episode extra's place among its parent's AniDB specials names (`parentSpecialPlace`), in a folder numbering the
 * parent's extras by place alone (`[Judas] Clannad S1/Extras/[Judas] Clannad - S01OVA01..02`: CLANNAD's second special, Tomoyo-hen, is
 * `S01OVA02`). Every condition holds, or none is read:
 * - each file of the run states the parent's own name, an extra kind and a number, and nothing more (no file names another work);
 * - the folder's other videos are the parent's plain episodes (no kind word); a kind-numbered file under another name sets the folder aside;
 * - the run numbers 1 to N, once each, N the parent's count of specials;
 * - every season the path or the file states is the parent's own (`Clannad S2/Extras/S02OVA02` is After Story's, Kyou-hen);
 * - exactly one folder qualifies.
 * Returns the file index, else null.
 *
 * @param {string[]} names
 * @param {any} target
 * @returns {number | null}
 */
export function parentSpecialPlaceFile (names, target) {
  const place = target?.episodeTitles?.parentSpecialPlace
  if (!place || !(Number(place.place) >= 1) || !(Number(place.count) >= Number(place.place)) || Number(target?.episodes) !== 1 ||
    Number(target?.nextEpisode) !== 1) return null
  const parent = relatedOf(target).find((relation) => Number(relation?.id) === Number(place.parentAnilistId))
  const parentNames = new Set(titlesOf(parent).map(foldAlnum).filter((name) => name.length >= 3))
  if (!parentNames.size) return null
  const season = Number(place.season) > 0 ? Number(place.season) : null
  /** @type {Map<string, number[]>} */
  const folders = new Map()
  names.forEach((name, index) => {
    if (!isVideoFilePath(name)) return
    const folder = name.slice(0, name.lastIndexOf('/') + 1)
    folders.set(folder, [...(folders.get(folder) || []), index])
  })
  const hits = []
  for (const [folder, indexes] of folders) {
    const run = []
    let foreign = false
    for (const index of indexes) {
      const leaf = (filePathSegments(names[index]).at(-1) || '').replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ')
      const rawReading = PLACE_NUMBERED.exec(leaf.replace(TAG_GROUPS, '').trim())
      const reading = (rawReading && parentNames.has(foldAlnum(rawReading[1])))
        ? rawReading
        : PLACE_NUMBERED.exec(leaf.replace(/^(?:\s*\([^)]*\))+/, '').replace(TAG_GROUPS, '').trim())
      // A file naming an extra any other way (`Show OVA 2 - Title`, `Show W OVA 2`) numbers the parent's extras its own way.
      if (!reading && PLACE_KIND_WORD.test(leaf)) { foreign = true; break }
      if (!reading) continue
      if (!parentNames.has(foldAlnum(reading[1]))) { foreign = true; break }
      run.push({ index, number: Number(reading[3]), season: reading[2] != null ? Number(reading[2]) : null })
    }
    if (foreign || !run.length) continue
    const numbers = run.map(({ number }) => number).sort((a, b) => a - b)
    if (numbers.length !== Number(place.count) || numbers.some((number, i) => number !== i + 1)) continue
    const folderSeasons = filePathSegments(folder).flatMap((segment) => {
      const seasons = explicitDirectorySeasons(segment)
      return seasons.length === 1 ? seasons : []
    })
    const stated = [...folderSeasons, ...run.map(({ season }) => season).filter((value) => value != null)]
    if (stated.some((value) => value !== season)) continue
    hits.push(run.find(({ number }) => number === Number(place.place)).index)
  }
  return hits.length === 1 ? hits[0] : null
}

/**
 * The doubts a place-numbered extra's file (`parentSpecialPlaceFile`) settles: which work the parent's name before the kind and number
 * means, and so which extra the file is; and which season a package naming several (`Seasons 1-2 + OVAs`) means for an unsuffixed extra,
 * the place file's folder stating none but the parent's own; and whether a file under the package's notes folder (`Extras/`) is the
 * extra's, as the parent-pack proofs settle it (`benchmarkVerifier.js` `unproven_extra_marker`). Never a conflict, a numbering, year,
 * safety or selection doubt.
 */
export const PARENT_SPECIAL_PLACE_SETTLES = new Set([
  ...['unqualified_head', 'extra_identity', 'alias_ownership', 'work_context_identity', 'path_context_identity', 'season_for_unsuffixed_target']
    .flatMap((doubt) => ['candidate_', 'manifest_', 'selected_file_'].map((scope) => `${scope}unproven_${doubt}`)),
  'selected_file_unproven_extra_marker',
  'selected_file_identity_or_episode_unproven'
])

/**
 * A proof of a place-numbered extra's file (`parentSpecialPlaceFile`) that keeps no conflict, no unsafe torrent and no doubt the
 * place does not settle (`PARENT_SPECIAL_PLACE_SETTLES`).
 * @param {any} proof
 */
export function parentSpecialPlaceSettles (proof) {
  return proof?.verdict === 'verified' || (proof?.verdict === 'ambiguous' && !proof.conflicts?.length &&
    proof.torrentSafety?.verdict !== 'rejected' && (proof.uncertainties || []).every((doubt) => PARENT_SPECIAL_PLACE_SETTLES.has(doubt)))
}

/**
 * Resolve a provider file hint against a parsed torrent manifest.
 *
 * We intentionally do not treat `index` alone as a raw manifest index. Torrentio's public
 * wording does not establish whether non-video files count. Its inner path is the concrete
 * claim; when that path maps to exactly one video file it is safe to select, and the status
 * records which coordinate interpretation happened to agree. A stale, absent, or ambiguous
 * path falls back to ordinary filename matching.
 *
 * @param {{ files?: Array<{path?: string, name?: string}> } | Array<{path?: string, name?: string}> | null | undefined} manifest
 * @param {unknown} hints
 * @returns {{ selectedFileIndexes: number[], usedFileIndexHint: boolean, fileIndexHintStatus: string }}
 */
export function manifestFileIndexHintSelection (manifest, hints) {
  const files = filesOf(manifest)
  const normalizedHints = normalizeFileIndexHints(hints)
  if (!normalizedHints.length) {
    return { selectedFileIndexes: [], usedFileIndexHint: false, fileIndexHintStatus: 'absent' }
  }
  // A stage represents one picker choice. A conflicting set cannot be combined as though it
  // meant several wanted files; it instead loses its hint and uses the ordinary resolver.
  if (normalizedHints.length !== 1) {
    return { selectedFileIndexes: [], usedFileIndexHint: false, fileIndexHintStatus: 'conflicting_provider_hints' }
  }
  const hint = normalizedHints[0]
  const hintPath = normalizedFilePath(hint.path)
  if (!hintPath) {
    return { selectedFileIndexes: [], usedFileIndexHint: false, fileIndexHintStatus: 'unusable_missing_provider_path' }
  }
  const videoIndexes = files.flatMap((file, index) => isVideoFilePath(fileName(file)) ? [index] : [])
  // The file at a place holds the provider's path, either path ending in the other.
  const holdsHint = (index) => {
    const path = normalizedFilePath(fileName(files[index]))
    return path === hintPath || path.endsWith(`/${hintPath}`) || hintPath.endsWith(`/${path}`)
  }
  const matchingIndexes = videoIndexes.filter(holdsHint)
  if (matchingIndexes.length !== 1) {
    return {
      selectedFileIndexes: [],
      usedFileIndexHint: false,
      fileIndexHintStatus: matchingIndexes.length ? 'ambiguous_provider_path' : 'provider_path_not_in_manifest'
    }
  }
  const selectedIndex = matchingIndexes[0]
  const fileIndexHintStatus = holdsHint(hint.index) ? 'path_confirmed_raw_index'
    : holdsHint(videoIndexes[hint.index]) ? 'path_confirmed_video_index' : 'path_confirmed_index_coordinate_mismatch'
  return { selectedFileIndexes: [selectedIndex], usedFileIndexHint: true, fileIndexHintStatus }
}

/**
 * A provider path is useful delivery guidance only while it survives the same package and
 * frozen-oracle checks as a filename-derived choice. If it points at a wrong season, a film,
 * or a separately named sibling, fall back to ordinary eligible files; when there are none,
 * preserve an explicit veto rather than selecting every video in the swarm.
 *
 * @param {{ files?: Array<{path?: string, name?: string, length?: number}>, infoHash?: string, name?: string } | Array<{path?: string, name?: string, length?: number}> | null | undefined} manifest
 * @param {{ wantedEpisodes?: Array<number | string>, extrasTarget?: boolean, extrasKind?: string | null, seasonHint?: number | null, fileIndexHints?: Array<{ index: number, path?: string, source?: string }> }} intent
 * @param {{ target?: any, candidate?: { title?: string, infoHash?: string, isPack?: boolean } }} [opts]
 * @returns {{ selectedFileIndexes: number[], rejectedFileIndexes: number[], selectionVetoed: boolean, usedFileIndexHint: boolean, fileIndexHintStatus: string, providerHintRejected?: boolean }}
 */
export function seasonalManifestIntentFileSelection (manifest, intent, opts = {}) {
  const files = filesOf(manifest)
  if (opts.candidate) {
    opts = { ...opts, candidate: { ...opts.candidate,
      isPack: !!opts.candidate.isPack || !!releaseSeasonSpan(opts.candidate.title || '') ||
        files.filter(file => isVideoFilePath(fileName(file))).length > 1 } }
  }
  // Share the verifier's normalized path list so `packGroupCache`, `packFolderSolved`, and `packSeasonsCache` reuse across selection and verification.
  const paths = manifestPathsFor(manifest)
  const names = files.map(fileName)
  const selectionOpts = {
    extrasTarget: !!intent?.extrasTarget && (!opts.target || seasonalTargetIsExtra(opts.target)),
    extrasKind: intent?.extrasKind || null,
    seasonHint: intent?.seasonHint,
    target: opts.target,
    targetTitles: [...titlesOf(opts.target), ...(opts.target?.rawSearchTitles || [])],
    // The torrent's own name: a film batch says so there (`{Film 1-6 Batch}`), its files may not (`seriesRunFileForFilm`).
    packName: opts.candidate?.title || manifest?.name || ''
  }
  const intentEpisodes = Array.isArray(intent?.wantedEpisodes) ? intent.wantedEpisodes : []
  // A later season in a pack numbered on from its direct prequel: its episode n is file P+n, and the local number n is the prequel's.
  // The verifier vetoes the local file; asking for the offset number here is what lets delivery find the right one.
  const continuousPack = opts.target && !selectionOpts.extrasTarget && intentEpisodes.length
    ? prequelContinuousPackMapping(opts.target, names,
      { headlines: [opts.candidate?.title, Array.isArray(manifest) ? null : manifest?.name] })
    : null
  const wantedEpisodes = continuousPack?.status === 'mapped' ? [continuousPack.packEpisode] : intentEpisodes
  const targetRequest = normalizeSeasonalTargetReference(opts?.target || intent)
  const hint = manifestFileIndexHintSelection(files, intent?.fileIndexHints)
  // The full manifest oracle on a selection of this torrent's files.
  const proveFiles = (selectedFileIndexes) => verifyBenchmarkTorrentManifest(opts.candidate, opts.target,
    Array.isArray(manifest) ? { files } : manifest, { selectedFileIndexes, wholePackFallback: false, catalogReference: opts.catalogReference })
  // A selection the filename path proved, with the files it set aside.
  const chosen = (selectedFileIndexes, rejectedFileIndexes, rest = {}) => ({ ...rest, selectedFileIndexes, rejectedFileIndexes, selectionVetoed: false,
    usedFileIndexHint: false, fileIndexHintStatus: hint.fileIndexHintStatus })
  if (!hint.usedFileIndexHint) {
    // A multi-season collection pack whose explicit `Season <seasonHint>` folders number continuously past `chainEpisodes`
    // (`ownSeasonChainFileIndex`: e.g. `Season 4` holding `Ep 101..660` after `chainEpisodes=100`): take `chain + ep` before
    // plain filename selection can pick `Ep 300` (which is Season 4 ep 200) for ep 300.
    const chainSeason = opts.target && opts.candidate && !selectionOpts.extrasTarget
      ? (() => {
          const s = ownSeasonChainFileIndex(opts.target, names)
          return s >= 0 ? s : arcRangeFolderFile(opts.target, names)
        })()
      : -1
    if (chainSeason >= 0 && proveFiles([chainSeason]).verdict === 'verified') {
      return chosen([chainSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== chainSeason ? [index] : []), { ownSeasonChain: true })
    }
    const filenameSelection = seasonalWantedFileSelection(names, wantedEpisodes, selectionOpts)
    let filenameVerified = false
    // The numbers naming the target's one key: its own, mapped, absolute or TV-slot number, or its continuous pack number.
    const keyNumbers = new Set([opts.target?.nextEpisode, opts.target?.mappedEpisode, opts.target?.absoluteEpisode, partSeasonKey(opts.target),
      opts.target?.tvSlotEpisode, continuousPack?.status === 'mapped' ? continuousPack.packEpisode : null].map(Number))
    if (wantedEpisodes.length && wantedEpisodes.every((episode) => keyNumbers.has(Number(episode))) &&
      filenameSelection.selectedFileIndexes.length > 1 && opts.target && opts.candidate) {
      // A numbered interview or alternate cut can resemble the requested episode. Narrow only when exactly one file proves the entire
      // target independently; duplicate valid encodes and multi-episode requests retain their ambiguity.
      const proofs = filenameSelection.selectedFileIndexes.map(index => ({ index, proof: proveFiles([index]) }))
        .filter(({ proof }) => proof.verdict === 'verified')
      // Of the files proving it, one stating the episode alone beats one stating a range holding it (`- 01-12`: a clip or a
      // compilation), and one whose own name proves the target beats one proven only by its folder or a settle (`Hamatora -
      // 04` or `Radiant - 04`, the prequel's name, beside `Re_Hamatora - 04` or `Radiant 2 - 04`): only those are delivered.
      const single = proofs.filter(({ index }) => !releaseEpisodeSpan(names[index].split('/').pop(), selectionOpts.targetTitles) &&
        episodesFromFileName(names[index], { target: opts.target }).length === 1)
      // Nor is a file under a tenth of the largest one proving the key an episode of it (a 10 MB clip beside 900 MB episodes);
      // nor, of the rest, one named as another with words after it (`Show - 05 - Clean ED` beside `Show - 05`).
      // A twin whose words after the other's name name a kind of cut (`- 05 - Making` beside `- 05`) is that cut, whatever its size.
      const proving = single.length ? single : proofs
      const provingNames = proving.map((proof) => names[proof.index])
      const cuts = proving.filter(({ index }) => wordsNameExtraKind(twinTail(names[index], provingNames)))
      const plain = cuts.length && cuts.length < proving.length ? proving.filter((proof) => !cuts.includes(proof)) : proving
      const largest = Math.max(0, ...plain.map(({ index }) => Number(files[index]?.length) || 0))
      const sized = plain.filter(({ index }) => !(Number(files[index]?.length) * 10 < largest))
      const sizedNames = sized.map((proof) => names[proof.index])
      const untailed = sized.filter(({ index }) => !plainTwinTail(names[index], sizedNames))
      const ranked = untailed.length ? untailed : sized
      const softsub = ranked.length > 1 ? ranked.filter(({ index }) => !/\bre\s*encode\b/i.test(names[index].replace(/[_.[\]()-]/g, ' '))) : []
      const cleanCopy = softsub.length && softsub.length < ranked.length ? softsub : ranked
      const named = cleanCopy.filter(({ proof }) => [proof.selectedFiles[0]?.verification?.pathVerification,
        proof.selectedFiles[0]?.verification?.basenameVerification].some((reading) => reading?.verdict === 'verified'))
      const preferred = (named.length ? named : cleanCopy).map(({ index }) => index)
      const proven = preferred.length < proofs.length ? preferred : proofs.map(({ index }) => index)
      if (proven.length === 1 || preferred.length < proofs.length) {
        filenameSelection.rejectedFileIndexes.push(...filenameSelection.selectedFileIndexes.filter(index => !proven.includes(index)))
        filenameSelection.selectedFileIndexes = proven
      }
    }
    if (filenameSelection.selectedFileIndexes.length && opts.target && opts.candidate) {
      const verification = proveFiles(filenameSelection.selectedFileIndexes)
      filenameVerified = verification.verdict === 'verified'
      // Only a selected file's own contradiction (`selected_file_*`, `delivery_selected_*`) rejects the choice: a torrent-level one (its
      // name, its catalog row, its hash) says nothing of which of its files is the target's, and still refuses the delivery in the
      // verifier. Path-only callers do not have file lengths yet: a missing length is no contradiction there.
      const contradicts = verification.conflicts.some(conflict => /^(?:selected_file|delivery_selected)_/.test(conflict) &&
        !(conflict === 'delivery_selected_video_has_invalid_length' && filenameSelection.selectedFileIndexes.every(index => files[index]?.length == null)))
      if (contradicts) {
        // A local episode number can point into the wrong season of an absolute batch. Remove contradicted choices before trying frozen
        // alternatives; recovery below still requires one fully verified replacement file.
        filenameSelection.rejectedFileIndexes.push(...filenameSelection.selectedFileIndexes)
        filenameSelection.selectedFileIndexes = []
      }
    }
    // Files stating the episode in several seasons (`Season 1/S01E01`, `Season 2/S02E01`) for a target with no frozen season: the
    // one file the full oracle proves on its own is the target's (its own name states the season the target is).
    if (!filenameVerified && filenameSelection.seasonTie && opts.target && opts.candidate) {
      const proven = filenameSelection.seasonTie.filter((index) => proveFiles([index]).verdict === 'verified')
      if (proven.length === 1) return chosen(proven, filenameSelection.rejectedFileIndexes.filter((index) => index !== proven[0]))
    }
    // The resolver reports the catalog episode, which need not be the number
    // printed inside a batch. Try frozen mapping alternatives only when the
    // original intent found nothing safe, and require one independently proven file.
    // An extra's key counted on past its one serial parent's run (`Show - 13`, the OVA after 12 episodes) is read as a plain number.
    const parents = selectionOpts.extrasTarget ? relatedOf(opts.target).filter((relation) => ['PREQUEL', 'PARENT'].includes(relation?.relationType) &&
      ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(relation))) : []
    const parentCounted = parents.length === 1 && Number(parents[0].episodes) > 0 ? Number(parents[0].episodes) + Number(opts.target?.nextEpisode) : null
    let cachedPackEpisodes = null
    const packEpisodesOf = () => (cachedPackEpisodes ||= allPackNumberingOffsets(opts.target, paths).map((offset) => Number(opts.target.nextEpisode) + offset))
    if (!filenameVerified && opts.target && opts.candidate && (!selectionOpts.extrasTarget || parentCounted)) {
      // A folder's own numbering convention (`packNumberingOffsets`) names the file of the target's key too.
      const packEpisodes = packEpisodesOf()
      // The key's other counts (`weeklyRelease.counted`: AniList's chain count numbered on to it, ani.zip's absolute), which the
      // oracle places by the release date; the numbers counted on (`countedOnNumbers`) stand with no schedule too.
      const alternatives = [...new Set(selectionOpts.extrasTarget ? [parentCounted] : [opts.target.mappedEpisode, opts.target.absoluteEpisode, opts.target.tvSlotEpisode, partSeasonKey(opts.target),
        ...countedOnNumbers(opts.target), ...(opts.target.weeklyRelease?.counted || []).map((count) => count.number), ...packEpisodes])]
        .filter(value => Number.isInteger(value) && value > 0 && !wantedEpisodes.includes(value))
      // Each alternative is tried on its own: exactly one file, independently proven, is delivered.
      const alternativeOpts = selectionOpts.extrasTarget ? { ...selectionOpts, extrasTarget: false, extrasKind: null } : selectionOpts
      const plain = [
        ...alternatives.map((value) => seasonalWantedFileSelection(names, [value], alternativeOpts)),
        ...(selectionOpts.extrasTarget && parentCounted ? [seasonalWantedFileSelection(names, [parentCounted], selectionOpts)] : [])
      ].filter((mapped) => mapped.selectedFileIndexes.length === 1 && proveFiles(mapped.selectedFileIndexes).verdict === 'verified')
      // A season label over a number counted on (`seasonLabelCountsOn`, benchmarkVerifier.js: `Chibi Godzilla Raids Again - S01E120`
      // for the fourth season's key 16, a group running the whole work as one season; out in the key's own week, for an entry the
      // catalogue maps no row of): the file is looked for under the season it states, and still proven on its own.
      const publishedAt = releasePublishedAt(opts.candidate)
      const labelled = selectionOpts.extrasTarget || plain.length ? [] : countedOnNumbers(opts.target).flatMap((value) => {
        const stated = new RegExp(String.raw`(?:^|[^A-Za-z0-9])S(\d{1,2})[ ._-]?E0*${value}(?!\d)`, 'i')
        const seasons = [...new Set(names.filter(isVideoFilePath).map((name) => Number(stated.exec(String(name).split('/').pop() || '')?.[1])).filter((season) => season > 0))]
        return seasons.filter((season) => season !== Number(selectionOpts.seasonHint) && seasonLabelCountsOn(opts.target, season, value, publishedAt))
          .map((season) => seasonalWantedFileSelection(names, [value], { ...alternativeOpts, seasonHint: season }))
      }).filter((mapped) => mapped.selectedFileIndexes.length === 1 && proveFiles(mapped.selectedFileIndexes).verdict === 'verified')
      const proven = [...plain, ...labelled]
      if (new Set(proven.map((mapped) => mapped.selectedFileIndexes[0])).size === 1) {
        return chosen(proven[0].selectedFileIndexes, [...new Set([...filenameSelection.rejectedFileIndexes, ...proven[0].rejectedFileIndexes])], proven[0])
      }
    }
    // A release naming the target by an own title's season (`[DB] Tokyo Ghoul:re 2nd Season` of `Tokyo Ghoul:re 2`, TVDB's season 3)
    // numbers its files in that season: they are read so, and exactly one file, independently proven, is delivered.
    const ownSeason = !filenameVerified && opts.target && opts.candidate && !selectionOpts.extrasTarget
      ? [opts.candidate.title, Array.isArray(manifest) ? null : manifest?.name].map((name) => ownTitleSeasonNamed(name || '', opts.target)).find((season) => season != null) ?? ownerStatedSeasonFor(opts.target.anilistId) : null
    // ... or the season the owner's per-show fix says the show's own names count it as (catalogAliases.js `ownerStatedSeasonFor`: To Be
    // Hero X, the franchise's third season, numbered `TO.BE.HERO.X.S01E09` by its groups).
    if (ownSeason != null && ownSeason !== Number(selectionOpts.seasonHint)) {
      const own = seasonalWantedFileSelection(names, wantedEpisodes, { ...selectionOpts, seasonHint: ownSeason })
      if (own.selectedFileIndexes.length === 1 && proveFiles(own.selectedFileIndexes).verdict === 'verified') {
        return chosen(own.selectedFileIndexes, [...new Set([...filenameSelection.rejectedFileIndexes, ...own.rejectedFileIndexes])], own)
      }
    }
    // The file of the key's own number in a season folder that states the slice of the entry's own run it holds (`ownRunSliceFolder`:
    // `Detective Conan - S04 (1999) - [129-173]/Detective Conan - 172 ...`), when it is the only such file and the full oracle proves it,
    // or when duplicate verified encodes of that exact episode sit in the same slice folder (`356` and `356 Remastered`).
    const sliced = !filenameVerified && opts.target && opts.candidate && !selectionOpts.extrasTarget
      ? names.flatMap((name, index) => isVideoFilePath(name) && ownRunSliceFolder(opts.target, names, name) ? [index] : []) : []
    if (sliced.length === 1 && proveFiles(sliced).verdict === 'verified') {
      return chosen(sliced, names.flatMap((name, index) => isVideoFilePath(name) && index !== sliced[0] ? [index] : []), { ownRunSlice: true })
    }
    if (sliced.length > 1) {
      const sliceDir = (index) => names[index].slice(0, names[index].lastIndexOf('/') + 1)
      if (sliced.every((index) => sliceDir(index) === sliceDir(sliced[0]) && proveFiles([index]).verdict === 'verified')) {
        const pick = [...sliced].sort((a, b) => {
          const remA = /\bremaster(?:ed)?\b/i.test(names[a]) ? 1 : 0
          const remB = /\bremaster(?:ed)?\b/i.test(names[b]) ? 1 : 0
          if (remA !== remB) return remB - remA
          const lenA = Number(files[a]?.length) || 0
          const lenB = Number(files[b]?.length) || 0
          if (lenA !== lenB) return lenB - lenA
          return a - b
        })[0]
        return chosen([pick], names.flatMap((name, index) => isVideoFilePath(name) && index !== pick ? [index] : []), { ownRunSlice: true })
      }
    }
    // A file numbered by the key's TVDB slot and its absolute number (`Season 03/[Sokudo] Dragon Ball S03E08 (036)` for Dragon Ball's 36:
    // `dualNumberedFileIndex`), when the full oracle proves it alone.
    const dual = !filenameVerified && opts.target && opts.candidate && !selectionOpts.extrasTarget ? dualNumberedFileIndex(opts.target, names) : -1
    if (dual >= 0 && proveFiles([dual]).verdict === 'verified') {
      return chosen([dual], names.flatMap((name, index) => isVideoFilePath(name) && index !== dual ? [index] : []), { dualNumbered: true })
    }
    // Owner rule 44: the one video joining the key with other episodes (`... 031-060.mkv`, `joinedFileSpan`), when nothing else proved the
    // key and the full oracle proves it alone. The wanted numbers are the one key's own numberings (its number, and its counted-on one:
    // `2` and `32` for Ling Jian Zun 2's second episode), never a run of keys.
    const joinedKeyNumbers = opts.target ? [opts.target.nextEpisode, opts.target.absoluteEpisode, opts.target.mappedEpisode].map(Number).filter((n) => n > 0) : []
    const oneKey = wantedEpisodes.length === 1 || (wantedEpisodes.length > 1 && wantedEpisodes.every((n) => joinedKeyNumbers.includes(Number(n))))
    const joinedFiles = !filenameVerified && opts.target && opts.candidate && !selectionOpts.extrasTarget && oneKey
      ? names.flatMap((name, index) => isVideoFilePath(name) && joinedFileSpan(name, opts.target) ? [index] : []) : []
    if (joinedFiles.length === 1 && proveFiles(joinedFiles).verdict === 'verified') {
      return chosen(joinedFiles, names.flatMap((name, index) => isVideoFilePath(name) && index !== joinedFiles[0] ? [index] : []), { joinedFile: true })
    }
    // A one-episode extra no name proves, in its parent's extras folder numbered by place alone (`[Judas] Clannad S1/Extras/... S01OVA02`):
    // the file at its place among the parent's AniDB specials by air date (`parentSpecialPlaceFile`), when the full oracle keeps no doubt
    // but which work the parent's name there means (`parentSpecialPlaceSettles`).
    const placed = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate ? parentSpecialPlaceFile(names, opts.target) : null
    if (placed != null && parentSpecialPlaceSettles(proveFiles([placed]))) {
      return chosen([placed], names.flatMap((name, index) => isVideoFilePath(name) && index !== placed ? [index] : []), { parentSpecialPlace: true })
    }
    // A several-episode extra's own run folder in its parent's pack (`+A-Channel/..._01..11` beside the parent's `..._01..12`), its count
    // no other work's (`extraFolderRunFile`): the file stating the wanted number there, when the full oracle proves it alone.
    const folderRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? extraFolderRunFile(names, opts.target, wantedEpisodes, releasePublishedAt(opts.candidate)) : -1
    if (folderRun >= 0 && proveFiles([folderRun]).verdict === 'verified') {
      return chosen([folderRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== folderRun ? [index] : []))
    }
    // A several-episode extra's run its files name by the extra's own title in its parent's pack (`Letter_Bee_Extras_Letter_Bee_Academy_
    // Ep01..25` beside the parent's `Letter_Bee_Ep01..25`; `extraNamedRunFile`): the file stating the wanted number there, when the full
    // oracle proves it alone.
    const namedRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? extraNamedRunFile(names, opts.target, wantedEpisodes) : -1
    if (namedRun >= 0 && proveFiles([namedRun]).verdict === 'verified') {
      return chosen([namedRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== namedRun ? [index] : []))
    }
    const ovaExtraRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? ovaParentExtraRunFile(names, opts.target, wantedEpisodes, releasePublishedAt(opts.candidate)) : -1
    if (ovaExtraRun >= 0 && proveFiles([ovaExtraRun]).verdict === 'verified') {
      return chosen([ovaExtraRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaExtraRun ? [index] : []))
    }
    const movieExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? movieParentLoneExtraFile(names, opts.target, wantedEpisodes, releasePublishedAt(opts.candidate)) : -1
    if (movieExtra >= 0 && proveFiles([movieExtra]).verdict === 'verified') {
      return chosen([movieExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== movieExtra ? [index] : []))
    }
    const titleSlotExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? ownTitleEpisodeSlotFile(names, opts.target, wantedEpisodes) : -1
    if (titleSlotExtra >= 0 && proveFiles([titleSlotExtra]).verdict === 'verified') {
      return chosen([titleSlotExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== titleSlotExtra ? [index] : []))
    }
    const parentSeasonSlot = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentSeasonSlotExtrasFile(names, opts.target, wantedEpisodes, releasePublishedAt(opts.candidate)) : -1
    if (parentSeasonSlot >= 0 && proveFiles([parentSeasonSlot]).verdict === 'verified') {
      return chosen([parentSeasonSlot], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSeasonSlot ? [index] : []))
    }
    const otherLoneExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? otherSeriesLoneExtraFile(names, opts.target, wantedEpisodes) : -1
    if (otherLoneExtra >= 0 && proveFiles([otherLoneExtra]).verdict === 'verified') {
      return chosen([otherLoneExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== otherLoneExtra ? [index] : []))
    }
    const otherExtraRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? otherSeriesExtraRunFile(names, opts.target, wantedEpisodes) : -1
    if (otherExtraRun >= 0 && proveFiles([otherExtraRun]).verdict === 'verified') {
      return chosen([otherExtraRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== otherExtraRun ? [index] : []))
    }
    const seqPrologueZero = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? sequelPrologueZeroExtraFile(names, opts.target, wantedEpisodes, [opts.candidate?.title, Array.isArray(manifest) ? null : manifest?.name]) : -1
    if (seqPrologueZero >= 0 && proveFiles([seqPrologueZero]).verdict === 'verified') {
      return chosen([seqPrologueZero], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqPrologueZero ? [index] : []))
    }
    const specialSlotTitled = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? specialSlotTitledPackFile(names, opts.target, wantedEpisodes, opts.candidate?.title) : -1
    if (specialSlotTitled >= 0 && proveFiles([specialSlotTitled]).verdict === 'verified') {
      return chosen([specialSlotTitled], names.flatMap((name, index) => isVideoFilePath(name) && index !== specialSlotTitled ? [index] : []))
    }
    const uniqueLitExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? uniqueOwnLiteralTitleVideo(names, opts.target) : -1
    if (uniqueLitExtra >= 0 && proveFiles([uniqueLitExtra]).verdict === 'verified') {
      return chosen([uniqueLitExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueLitExtra ? [index] : []))
    }
    const dualTitledExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? dualTitledTwoEpExtraFile(names, opts.target, wantedEpisodes) : -1
    if (dualTitledExtra >= 0 && proveFiles([dualTitledExtra]).verdict === 'verified') {
      return chosen([dualTitledExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== dualTitledExtra ? [index] : []))
    }
    const numberedBoxOwn = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? numberedBoxOwnFolderRunFile(names, opts.target, wantedEpisodes) : -1
    if (numberedBoxOwn >= 0 && proveFiles([numberedBoxOwn]).verdict === 'verified') {
      return chosen([numberedBoxOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== numberedBoxOwn ? [index] : []))
    }
    const parentSubfolderKind = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentSubfolderExactKindRunFile(names, opts.target, wantedEpisodes) : -1
    if (parentSubfolderKind >= 0 && proveFiles([parentSubfolderKind]).verdict === 'verified') {
      return chosen([parentSubfolderKind], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSubfolderKind ? [index] : []))
    }
    const standaloneExactOva = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? standaloneExactCountOvaPackFile(names, opts.target, wantedEpisodes) : -1
    if (standaloneExactOva >= 0 && proveFiles([standaloneExactOva]).verdict === 'verified') {
      return chosen([standaloneExactOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneExactOva ? [index] : []))
    }
    const movieCodedExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? movieParentCodedExtraRunFile(names, opts.target, wantedEpisodes) : -1
    if (movieCodedExtra >= 0 && proveFiles([movieCodedExtra]).verdict === 'verified') {
      return chosen([movieCodedExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== movieCodedExtra ? [index] : []))
    }
    const ovaLoneSp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? ovaParentLoneSpecialFile(names, opts.target, wantedEpisodes) : -1
    if (ovaLoneSp >= 0 && proveFiles([ovaLoneSp]).verdict === 'verified') {
      return chosen([ovaLoneSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaLoneSp ? [index] : []))
    }
    const subFolderLone = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackSubtitleSubfolderLoneFile(names, opts.target, wantedEpisodes) : -1
    if (subFolderLone >= 0 && proveFiles([subFolderLone]).verdict === 'verified') {
      return chosen([subFolderLone], names.flatMap((name, index) => isVideoFilePath(name) && index !== subFolderLone ? [index] : []))
    }
    const splitFilm = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? splitFilmPartOneFile(names, opts.target) : -1
    if (splitFilm >= 0 && proveFiles([splitFilm]).verdict === 'verified') {
      return chosen([splitFilm], names.flatMap((name, index) => isVideoFilePath(name) && index !== splitFilm ? [index] : []))
    }
    const halfPastParent = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? halfEpisodePastParentLoneFile(names, opts.target, wantedEpisodes) : -1
    if (halfPastParent >= 0 && proveFiles([halfPastParent]).verdict === 'verified') {
      return chosen([halfPastParent], names.flatMap((name, index) => isVideoFilePath(name) && index !== halfPastParent ? [index] : []))
    }
    const nativeColonOva = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? nativeHeadColonOvaPackFile(names, opts.target, wantedEpisodes, opts.candidate?.title) : -1
    if (nativeColonOva >= 0 && proveFiles([nativeColonOva]).verdict === 'verified') {
      return chosen([nativeColonOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeColonOva ? [index] : []))
    }
    const nativeBracketKind = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? nativeBracketKindRunFile(names, opts.target, wantedEpisodes) : -1
    if (nativeBracketKind >= 0 && proveFiles([nativeBracketKind]).verdict === 'verified') {
      return chosen([nativeBracketKind], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeBracketKind ? [index] : []))
    }
    const sequelSubRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? sequelExtendedOwnSubtitleRunFile(names, opts.target, wantedEpisodes) : -1
    if (sequelSubRun >= 0 && proveFiles([sequelSubRun]).verdict === 'verified') {
      return chosen([sequelSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== sequelSubRun ? [index] : []))
    }
    const sequelWordBag = !filenameVerified && opts.target && opts.candidate && ['OVA', 'MOVIE'].includes(formatOf(opts.target)) && Number(opts.target?.episodes) === 1
      ? sequelWordBagInstallmentFile(names, opts.target) : -1
    if (sequelWordBag >= 0 && proveFiles([sequelWordBag]).verdict === 'verified') {
      return chosen([sequelWordBag], names.flatMap((name, index) => isVideoFilePath(name) && index !== sequelWordBag ? [index] : []))
    }
    const mirroredOwnExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? mirroredQualityOwnTitleExtraFile(names, opts.target, wantedEpisodes) : -1
    if (mirroredOwnExtra >= 0 && proveFiles([mirroredOwnExtra]).verdict === 'verified') {
      return chosen([mirroredOwnExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirroredOwnExtra ? [index] : []))
    }
    const dedicatedOad = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackDedicatedOadFolderLoneFile(names, opts.target) : -1
    if (dedicatedOad >= 0 && proveFiles([dedicatedOad]).verdict === 'verified') {
      return chosen([dedicatedOad], names.flatMap((name, index) => isVideoFilePath(name) && index !== dedicatedOad ? [index] : []))
    }
    const ovaHalfEp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? ovaParentNamedHalfEpisodeFile(names, opts.target) : -1
    if (ovaHalfEp >= 0 && proveFiles([ovaHalfEp]).verdict === 'verified') {
      return chosen([ovaHalfEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaHalfEp ? [index] : []))
    }
    const countedPlusKind = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackCountedPlusKindRunFile(names, opts.target, wantedEpisodes) : -1
    if (countedPlusKind >= 0 && proveFiles([countedPlusKind]).verdict === 'verified') {
      return chosen([countedPlusKind], names.flatMap((name, index) => isVideoFilePath(name) && index !== countedPlusKind ? [index] : []))
    }
    const specialDualOna = !filenameVerified && opts.target && opts.candidate && formatOf(opts.target) === 'ONA'
      ? ownSpecialTitledDualNumberOnaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (specialDualOna >= 0 && proveFiles([specialDualOna]).verdict === 'verified') {
      return chosen([specialDualOna], names.flatMap((name, index) => isVideoFilePath(name) && index !== specialDualOna ? [index] : []))
    }
    const joinedPremiere = !filenameVerified && opts.target && opts.candidate
      ? exactSpanJoinedPremiereOwnTitleFile(names, opts.target, wantedEpisodes, Array.isArray(manifest) ? '' : manifest?.name) : -1
    if (joinedPremiere >= 0 && proveFiles([joinedPremiere]).verdict === 'verified') {
      return chosen([joinedPremiere], names.flatMap((name, index) => isVideoFilePath(name) && index !== joinedPremiere ? [index] : []), { joinedFile: true })
    }
    const seasonStartOne = !filenameVerified && opts.target && opts.candidate
      ? explicitSeasonStartAtOneFile(names, opts.target, [Number(opts.target?.nextEpisode)], [opts.candidate?.title, Array.isArray(manifest) ? '' : manifest?.name]) : -1
    if (seasonStartOne >= 0 && proveFiles([seasonStartOne]).verdict === 'verified') {
      return chosen([seasonStartOne], names.flatMap((name, index) => isVideoFilePath(name) && index !== seasonStartOne ? [index] : []))
    }
    const omakeRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackOmakeRunFile(names, opts.target, wantedEpisodes) : -1
    if (omakeRun >= 0 && proveFiles([omakeRun]).verdict === 'verified') {
      return chosen([omakeRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== omakeRun ? [index] : []))
    }
    const uniqueSubExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? uniqueCountNamedExtraSubfolderFile(names, opts.target, wantedEpisodes) : -1
    if (uniqueSubExtra >= 0 && proveFiles([uniqueSubExtra]).verdict === 'verified') {
      return chosen([uniqueSubExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueSubExtra ? [index] : []))
    }
    const lonePv = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackLonePvForPvTargetFile(names, opts.target) : -1
    if (lonePv >= 0 && proveFiles([lonePv]).verdict === 'verified') {
      return chosen([lonePv], names.flatMap((name, index) => isVideoFilePath(name) && index !== lonePv ? [index] : []))
    }
    const bundledTwoOva = !filenameVerified && opts.target && opts.candidate
      ? firstInBundledTwoOvaPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bundledTwoOva >= 0 && proveFiles([bundledTwoOva]).verdict === 'verified') {
      return chosen([bundledTwoOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== bundledTwoOva ? [index] : []))
    }
    const ofTotalRun = !filenameVerified && opts.target && opts.candidate
      ? ofTotalBracketRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ofTotalRun >= 0 && proveFiles([ofTotalRun]).verdict === 'verified') {
      return chosen([ofTotalRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== ofTotalRun ? [index] : []))
    }
    const inlineExtrasRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackInlineExtrasRunFile(names, opts.target, wantedEpisodes) : -1
    if (inlineExtrasRun >= 0 && proveFiles([inlineExtrasRun]).verdict === 'verified') {
      return chosen([inlineExtrasRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== inlineExtrasRun ? [index] : []))
    }
    const ownSpecialsOmake = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentFreeOwnSpecialsOmakePackFile(names, opts.target, wantedEpisodes, opts.candidate?.title) : -1
    if (ownSpecialsOmake >= 0 && proveFiles([ownSpecialsOmake]).verdict === 'verified') {
      return chosen([ownSpecialsOmake], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSpecialsOmake ? [index] : []))
    }
    const partJoined = !filenameVerified && opts.target && opts.candidate
      ? exactPartitionJoinedOwnTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (partJoined >= 0 && proveFiles([partJoined]).verdict === 'verified') {
      return chosen([partJoined], names.flatMap((name, index) => isVideoFilePath(name) && index !== partJoined ? [index] : []), { joinedFile: true })
    }
    const colonRange = !filenameVerified && opts.target && opts.candidate
      ? numberedColonHeadRangePackFile(names, opts.target, opts.candidate?.title) : -1
    if (colonRange >= 0 && proveFiles([colonRange]).verdict === 'verified') {
      return chosen([colonRange], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonRange ? [index] : []))
    }
    const soleTrailing = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackSoleTrailingEpisodeFile(names, opts.target, opts.candidate?.title) : -1
    if (soleTrailing >= 0 && proveFiles([soleTrailing]).verdict === 'verified') {
      return chosen([soleTrailing], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleTrailing ? [index] : []))
    }
    const offsetSequelOva = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackOffsetSequelOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (offsetSequelOva >= 0 && proveFiles([offsetSequelOva]).verdict === 'verified') {
      return chosen([offsetSequelOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== offsetSequelOva ? [index] : []))
    }
    const chronoFirstSpecials = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackChronologicalFirstSpecialsRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (chronoFirstSpecials >= 0 && proveFiles([chronoFirstSpecials]).verdict === 'verified') {
      return chosen([chronoFirstSpecials], names.flatMap((name, index) => isVideoFilePath(name) && index !== chronoFirstSpecials ? [index] : []))
    }
    const parentYearLoneSp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackParentYearLoneSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (parentYearLoneSp >= 0 && proveFiles([parentYearLoneSp]).verdict === 'verified') {
      return chosen([parentYearLoneSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentYearLoneSp ? [index] : []))
    }
    const uniqueCountLabeled = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackUniqueCountLabeledExtraRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (uniqueCountLabeled >= 0 && proveFiles([uniqueCountLabeled]).verdict === 'verified') {
      return chosen([uniqueCountLabeled], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueCountLabeled ? [index] : []))
    }
    const ovaSpecialRival = !filenameVerified && opts.target && opts.candidate
      ? ovaWithOnlySpecialRivalRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaSpecialRival >= 0 && proveFiles([ovaSpecialRival]).verdict === 'verified') {
      return chosen([ovaSpecialRival], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaSpecialRival ? [index] : []))
    }
    const firstCombinedSeq = !filenameVerified && opts.target && opts.candidate
      ? firstWorkCombinedSequelSpanFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstCombinedSeq >= 0 && proveFiles([firstCombinedSeq]).verdict === 'verified') {
      return chosen([firstCombinedSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstCombinedSeq ? [index] : []))
    }
    const slashSplitEp = !filenameVerified && opts.target && opts.candidate
      ? slashSplitTwoPartEpisodeFile(names, opts.target, opts.candidate?.title) : -1
    if (slashSplitEp >= 0 && proveFiles([slashSplitEp]).verdict === 'verified') {
      return chosen([slashSplitEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== slashSplitEp ? [index] : []))
    }
    const aoAliasSubfolder = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackAoAliasSubfolderSpecialsRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (aoAliasSubfolder >= 0 && proveFiles([aoAliasSubfolder]).verdict === 'verified') {
      return chosen([aoAliasSubfolder], names.flatMap((name, index) => isVideoFilePath(name) && index !== aoAliasSubfolder ? [index] : []))
    }
    const prequelExtraOffset = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackPrequelExtraOffsetRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (prequelExtraOffset >= 0 && proveFiles([prequelExtraOffset]).verdict === 'verified') {
      return chosen([prequelExtraOffset], names.flatMap((name, index) => isVideoFilePath(name) && index !== prequelExtraOffset ? [index] : []))
    }
    const sideStorySubSp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? sideStoryPackOwnSubtitleSpecialFile(names, opts.target) : -1
    if (sideStorySubSp >= 0 && proveFiles([sideStorySubSp]).verdict === 'verified') {
      return chosen([sideStorySubSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== sideStorySubSp ? [index] : []))
    }
    const altLetterEp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackSoleAlternateLetteredEpisodeFile(names, opts.target) : -1
    if (altLetterEp >= 0 && proveFiles([altLetterEp]).verdict === 'verified') {
      return chosen([altLetterEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== altLetterEp ? [index] : []))
    }
    const dupResRoman = !filenameVerified && opts.target && opts.candidate
      ? duplicateResolutionRomanOwnPartFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (dupResRoman >= 0 && proveFiles([dupResRoman]).verdict === 'verified') {
      return chosen([dupResRoman], names.flatMap((name, index) => isVideoFilePath(name) && index !== dupResRoman ? [index] : []))
    }
    const dedSpSpanExtra = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? dedicatedSpecialsListedSpanPlusExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dedSpSpanExtra >= 0 && proveFiles([dedSpSpanExtra]).verdict === 'verified') {
      return chosen([dedSpSpanExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== dedSpSpanExtra ? [index] : []))
    }
    const chainSpanSub = !filenameVerified && opts.target && opts.candidate
      ? chainSpanSubfolderEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chainSpanSub >= 0 && proveFiles([chainSpanSub]).verdict === 'verified') {
      return chosen([chainSpanSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== chainSpanSub ? [index] : []))
    }
    const seasonJoinedSub = !filenameVerified && opts.target && opts.candidate
      ? seasonJoinedPairSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (seasonJoinedSub >= 0 && proveFiles([seasonJoinedSub]).verdict === 'verified') {
      return chosen([seasonJoinedSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seasonJoinedSub ? [index] : []), { joinedFile: true })
    }
    const franchiseOvaHead = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? franchiseOvaFolderExactHeadRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (franchiseOvaHead >= 0 && proveFiles([franchiseOvaHead]).verdict === 'verified') {
      return chosen([franchiseOvaHead], names.flatMap((name, index) => isVideoFilePath(name) && index !== franchiseOvaHead ? [index] : []))
    }
    const multiPartMovieChain = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? multiPartMovieChainCombinedPackFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (multiPartMovieChain >= 0 && proveFiles([multiPartMovieChain]).verdict === 'verified') {
      return chosen([multiPartMovieChain], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiPartMovieChain ? [index] : []))
    }
    const prequelListedSpCountedOn = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? prequelPackListedSpecialsCountedOnRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (prequelListedSpCountedOn >= 0 && proveFiles([prequelListedSpCountedOn]).verdict === 'verified') {
      return chosen([prequelListedSpCountedOn], names.flatMap((name, index) => isVideoFilePath(name) && index !== prequelListedSpCountedOn ? [index] : []))
    }
    const chapterSpanJoined = !filenameVerified && opts.target && opts.candidate
      ? chapterSpanPartitionJoinedFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (chapterSpanJoined >= 0 && proveFiles([chapterSpanJoined]).verdict === 'verified') {
      return chosen([chapterSpanJoined], names.flatMap((name, index) => isVideoFilePath(name) && index !== chapterSpanJoined ? [index] : []), { joinedFile: true })
    }
    const dedOwnTitleSpSpan = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? dedicatedOwnTitleSpecialsListedSpanFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dedOwnTitleSpSpan >= 0 && proveFiles([dedOwnTitleSpSpan]).verdict === 'verified') {
      return chosen([dedOwnTitleSpSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== dedOwnTitleSpSpan ? [index] : []))
    }
    const subAndKindLone = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackSubtitleAndKindLoneFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (subAndKindLone >= 0 && proveFiles([subAndKindLone]).verdict === 'verified') {
      return chosen([subAndKindLone], names.flatMap((name, index) => isVideoFilePath(name) && index !== subAndKindLone ? [index] : []))
    }
    const ownTitleYearSyn = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? listedOwnTitleAndYearUniqueSynonymFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownTitleYearSyn >= 0 && proveFiles([ownTitleYearSyn]).verdict === 'verified') {
      return chosen([ownTitleYearSyn], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownTitleYearSyn ? [index] : []))
    }
    const namedExtraSubRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackNamedExtraSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (namedExtraSubRun >= 0 && proveFiles([namedExtraSubRun]).verdict === 'verified') {
      return chosen([namedExtraSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== namedExtraSubRun ? [index] : []))
    }
    const franSpJoinedSyn = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? franchiseSpecialsJoinedSynonymsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSpJoinedSyn >= 0 && proveFiles([franSpJoinedSyn]).verdict === 'verified') {
      return chosen([franSpJoinedSyn], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSpJoinedSyn ? [index] : []), { joinedFile: true })
    }
    const preqPlusOwnSpan = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? prequelPlusOwnExactSpanCountedOnFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqPlusOwnSpan >= 0 && proveFiles([preqPlusOwnSpan]).verdict === 'verified') {
      return chosen([preqPlusOwnSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqPlusOwnSpan ? [index] : []))
    }
    const listedSpSubRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? listedSpecialsOwnSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedSpSubRun >= 0 && proveFiles([listedSpSubRun]).verdict === 'verified') {
      return chosen([listedSpSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedSpSubRun ? [index] : []))
    }
    const countedOnEx = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackCountedOnExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (countedOnEx >= 0 && proveFiles([countedOnEx]).verdict === 'verified') {
      return chosen([countedOnEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== countedOnEx ? [index] : []))
    }
    const standaloneSubRun = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? standaloneExtraSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standaloneSubRun >= 0 && proveFiles([standaloneSubRun]).verdict === 'verified') {
      return chosen([standaloneSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneSubRun ? [index] : []))
    }
    const franUniqEp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? franchisePackUniqueOwnEpisodeTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (franUniqEp >= 0 && proveFiles([franUniqEp]).verdict === 'verified') {
      return chosen([franUniqEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== franUniqEp ? [index] : []))
    }
    const franUniqParts = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? franchisePackUniqueOwnEpisodePartsFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (franUniqParts >= 0 && proveFiles([franUniqParts]).verdict === 'verified') {
      return chosen([franUniqParts], names.flatMap((name, index) => isVideoFilePath(name) && index !== franUniqParts ? [index] : []))
    }
    const arcNamedSp = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? arcNamedSpecialsSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (arcNamedSp >= 0 && proveFiles([arcNamedSp]).verdict === 'verified') {
      return chosen([arcNamedSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== arcNamedSp ? [index] : []))
    }
    const soleOvaVsNonOva = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackSoleOvaVsNonOvaExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (soleOvaVsNonOva >= 0 && proveFiles([soleOvaVsNonOva]).verdict === 'verified') {
      return chosen([soleOvaVsNonOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleOvaVsNonOva ? [index] : []))
    }
    const franSubfolderRun = !filenameVerified && opts.target && opts.candidate
      ? franchisePackOwnSubtitleSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSubfolderRun >= 0 && proveFiles([franSubfolderRun]).verdict === 'verified') {
      return chosen([franSubfolderRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSubfolderRun ? [index] : []))
    }
    const ownLitSubfolder = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? ownLiteralSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (ownLitSubfolder >= 0 && proveFiles([ownLitSubfolder]).verdict === 'verified') {
      return chosen([ownLitSubfolder], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownLitSubfolder ? [index] : []))
    }
    const movieRomanOrd = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? moviePackRomanOrdinalFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (movieRomanOrd >= 0 && proveFiles([movieRomanOrd]).verdict === 'verified') {
      return chosen([movieRomanOrd], names.flatMap((name, index) => isVideoFilePath(name) && index !== movieRomanOrd ? [index] : []))
    }
    const yearTwoEpOva = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? yearDisambiguatedTwoEpOvaPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yearTwoEpOva >= 0 && proveFiles([yearTwoEpOva]).verdict === 'verified') {
      return chosen([yearTwoEpOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== yearTwoEpOva ? [index] : []))
    }
    const preqSpOrdSub = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? prequelSpecialOrdinalSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (preqSpOrdSub >= 0 && proveFiles([preqSpOrdSub]).verdict === 'verified') {
      return chosen([preqSpOrdSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSpOrdSub ? [index] : []))
    }
    const listedOvaOne = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? listedOvaOneSoleOvaInParentPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedOvaOne >= 0 && proveFiles([listedOvaOne]).verdict === 'verified') {
      return chosen([listedOvaOne], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedOvaOne ? [index] : []))
    }
    const subDeclNext = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentSubfolderDeclaredNextEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (subDeclNext >= 0 && proveFiles([subDeclNext]).verdict === 'verified') {
      return chosen([subDeclNext], names.flatMap((name, index) => isVideoFilePath(name) && index !== subDeclNext ? [index] : []))
    }
    const ovaHalfPast = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackOvaHalfEpisodePastParentFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (ovaHalfPast >= 0 && proveFiles([ovaHalfPast]).verdict === 'verified') {
      return chosen([ovaHalfPast], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaHalfPast ? [index] : []))
    }
    const splitSeasonReset = !filenameVerified && !selectionOpts.extrasTarget && opts.target && opts.candidate
      ? splitSeasonResetRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (splitSeasonReset >= 0 && proveFiles([splitSeasonReset]).verdict === 'verified') {
      return chosen([splitSeasonReset], names.flatMap((name, index) => isVideoFilePath(name) && index !== splitSeasonReset ? [index] : []))
    }
    const singleCompiledExtra = !filenameVerified && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? singleVideoCompiledExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (singleCompiledExtra >= 0 && proveFiles([singleCompiledExtra]).verdict === 'verified') {
      return chosen([singleCompiledExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== singleCompiledExtra ? [index] : []))
    }
    const placeCont = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentSpecialPlaceContinuationFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (placeCont >= 0 && proveFiles([placeCont]).verdict === 'verified') {
      return chosen([placeCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== placeCont ? [index] : []))
    }
    const loneUnnumTwoOva = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? parentPackLoneUnnumberedOvaForTwoEpOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (loneUnnumTwoOva >= 0 && proveFiles([loneUnnumTwoOva]).verdict === 'verified') {
      return chosen([loneUnnumTwoOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== loneUnnumTwoOva ? [index] : []))
    }
    const ownSubStemExtra = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentPackUniqueOwnSubtitleStemExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (ownSubStemExtra >= 0 && proveFiles([ownSubStemExtra]).verdict === 'verified') {
      return chosen([ownSubStemExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSubStemExtra ? [index] : []))
    }
    const standaloneCmRun = !filenameVerified && ['SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? standaloneCmSeriesExactPrefixRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standaloneCmRun >= 0 && proveFiles([standaloneCmRun]).verdict === 'verified') {
      return chosen([standaloneCmRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneCmRun ? [index] : []))
    }
    const exactCompiledInParent = !filenameVerified && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentPackExactOwnTitleCompiledVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (exactCompiledInParent >= 0 && proveFiles([exactCompiledInParent]).verdict === 'verified') {
      return chosen([exactCompiledInParent], names.flatMap((name, index) => isVideoFilePath(name) && index !== exactCompiledInParent ? [index] : []))
    }
    const ownSpecSeries = !filenameVerified && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? ownSpecialsTitledSeriesRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSpecSeries >= 0 && proveFiles([ownSpecSeries]).verdict === 'verified') {
      return chosen([ownSpecSeries], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSpecSeries ? [index] : []))
    }
    const tvShortDiscCompiled = !filenameVerified && formatOf(opts.target) === 'TV_SHORT' && opts.target && opts.candidate
      ? standaloneTvShortDiscCompiledFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (tvShortDiscCompiled >= 0 && proveFiles([tvShortDiscCompiled]).verdict === 'verified') {
      return chosen([tvShortDiscCompiled], names.flatMap((name, index) => isVideoFilePath(name) && index !== tvShortDiscCompiled ? [index] : []))
    }
    const firstCombSeqSub = !filenameVerified && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? firstWorkCombinedSequelSubtitleSpanFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstCombSeqSub >= 0 && proveFiles([firstCombSeqSub]).verdict === 'verified') {
      return chosen([firstCombSeqSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstCombSeqSub ? [index] : []))
    }
    const franQualSubRun = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchisePackQualifiedSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franQualSubRun >= 0 && proveFiles([franQualSubRun]).verdict === 'verified') {
      return chosen([franQualSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== franQualSubRun ? [index] : []))
    }
    const listedOwnParentSpan = !filenameVerified && ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? listedOwnTitleParentSpanSpecialRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedOwnParentSpan >= 0 && proveFiles([listedOwnParentSpan]).verdict === 'verified') {
      return chosen([listedOwnParentSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedOwnParentSpan ? [index] : []))
    }
    const listedDistSubSingle = !filenameVerified && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? listedDistinctiveSubtitleSingleCompiledExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedDistSubSingle >= 0 && proveFiles([listedDistSubSingle]).verdict === 'verified') {
      return chosen([listedDistSubSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedDistSubSingle ? [index] : []))
    }
    const parentEpZeroSpec = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackEpisodeZeroSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentEpZeroSpec >= 0 && proveFiles([parentEpZeroSpec]).verdict === 'verified') {
      return chosen([parentEpZeroSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentEpZeroSpec ? [index] : []))
    }
    const listedOwnKindSingle = !filenameVerified && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? listedOwnTitleAndKindSingleCompiledExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedOwnKindSingle >= 0 && proveFiles([listedOwnKindSingle]).verdict === 'verified') {
      return chosen([listedOwnKindSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedOwnKindSingle ? [index] : []))
    }
    const listedCustomSeason = !filenameVerified && ['ONA', 'OVA', 'SPECIAL', 'TV_SHORT'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? listedCustomSeasonMappedSeriesRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedCustomSeason >= 0 && proveFiles([listedCustomSeason]).verdict === 'verified') {
      return chosen([listedCustomSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedCustomSeason ? [index] : []))
    }
    const franTvdbS00Sub = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchisePackTvdbS00OwnSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franTvdbS00Sub >= 0 && proveFiles([franTvdbS00Sub]).verdict === 'verified') {
      return chosen([franTvdbS00Sub], names.flatMap((name, index) => isVideoFilePath(name) && index !== franTvdbS00Sub ? [index] : []))
    }
    const ovaPackSpRun = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? ovaPackOwnSpecialsRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaPackSpRun >= 0 && proveFiles([ovaPackSpRun]).verdict === 'verified') {
      return chosen([ovaPackSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaPackSpRun ? [index] : []))
    }
    const decMarkerSpec = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackDecimalMarkerSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (decMarkerSpec >= 0 && proveFiles([decMarkerSpec]).verdict === 'verified') {
      return chosen([decMarkerSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== decMarkerSpec ? [index] : []))
    }
    const franArcMovieOrd = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? franchisePackNamedArcMovieOrdinalFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franArcMovieOrd >= 0 && proveFiles([franArcMovieOrd]).verdict === 'verified') {
      return chosen([franArcMovieOrd], names.flatMap((name, index) => isVideoFilePath(name) && index !== franArcMovieOrd ? [index] : []))
    }
    const s00KwMovie = !filenameVerified && ['MOVIE', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentPackSeasonZeroDistinctiveKeywordMovieFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s00KwMovie >= 0 && proveFiles([s00KwMovie]).verdict === 'verified') {
      return chosen([s00KwMovie], names.flatMap((name, index) => isVideoFilePath(name) && index !== s00KwMovie ? [index] : []))
    }
    const franParentBonusRun = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchisePackParentSubfolderOwnNamedBonusRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franParentBonusRun >= 0 && proveFiles([franParentBonusRun]).verdict === 'verified') {
      return chosen([franParentBonusRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== franParentBonusRun ? [index] : []))
    }
    const parentExtrasSpRun = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackExtrasSubfolderExactSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentExtrasSpRun >= 0 && proveFiles([parentExtrasSpRun]).verdict === 'verified') {
      return chosen([parentExtrasSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExtrasSpRun ? [index] : []))
    }
    const parentDualKindRun = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? parentPackDualCountedKindRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentDualKindRun >= 0 && proveFiles([parentDualKindRun]).verdict === 'verified') {
      return chosen([parentDualKindRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentDualKindRun ? [index] : []))
    }
    const parentBonusSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackBonusVideoSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentBonusSp >= 0 && proveFiles([parentBonusSp]).verdict === 'verified') {
      return chosen([parentBonusSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentBonusSp ? [index] : []))
    }
    const yrS01Ova = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? yearQualifiedSeasonOneOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrS01Ova >= 0 && proveFiles([yrS01Ova]).verdict === 'verified') {
      return chosen([yrS01Ova], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrS01Ova ? [index] : []))
    }
    const soleBaseMov = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target
      ? soleMovieMatchingBaseSeriesTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleBaseMov >= 0 && proveFiles([soleBaseMov]).verdict === 'verified') {
      return chosen([soleBaseMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleBaseMov ? [index] : []))
    }
    const distRivalSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackDistantRivalLoneSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (distRivalSp >= 0 && proveFiles([distRivalSp]).verdict === 'verified') {
      return chosen([distRivalSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== distRivalSp ? [index] : []))
    }
    const kindTagOwn = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? franchisePackKindTaggedOwnTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (kindTagOwn >= 0 && proveFiles([kindTagOwn]).verdict === 'verified') {
      return chosen([kindTagOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== kindTagOwn ? [index] : []))
    }
    const franOwnSub = !filenameVerified && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? franchiseOwnLiteralSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (franOwnSub >= 0 && proveFiles([franOwnSub]).verdict === 'verified') {
      return chosen([franOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOwnSub ? [index] : []))
    }
    const parentS1KindRun = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackSeasonOneSubfolderExactKindRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentS1KindRun >= 0 && proveFiles([parentS1KindRun]).verdict === 'verified') {
      return chosen([parentS1KindRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentS1KindRun ? [index] : []))
    }
    const preqS02Sp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? prequelCountedOnSeasonSpecialsPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqS02Sp >= 0 && proveFiles([preqS02Sp]).verdict === 'verified') {
      return chosen([preqS02Sp], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqS02Sp ? [index] : []))
    }
    const parentDecEp = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackDeclaredDecimalEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentDecEp >= 0 && proveFiles([parentDecEp]).verdict === 'verified') {
      return chosen([parentDecEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentDecEp ? [index] : []))
    }
    const relUniqSubSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? relatedPackUniqueOwnSubtitleSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (relUniqSubSp >= 0 && proveFiles([relUniqSubSp]).verdict === 'verified') {
      return chosen([relUniqSubSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== relUniqSubSp ? [index] : []))
    }
    const parentExtOva = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackExtrasSubfolderKindRunWithLoneOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentExtOva >= 0 && proveFiles([parentExtOva]).verdict === 'verified') {
      return chosen([parentExtOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExtOva ? [index] : []))
    }
    const parentDecCodes = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentMovieExtrasEnumeratedDecimalCodesFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentDecCodes >= 0 && proveFiles([parentDecCodes]).verdict === 'verified') {
      return chosen([parentDecCodes], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentDecCodes ? [index] : []))
    }
    const movCreditJunk = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target
      ? moviePackSoleMovieWithCreditJunkFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movCreditJunk >= 0 && proveFiles([movCreditJunk]).verdict === 'verified') {
      return chosen([movCreditJunk], names.flatMap((name, index) => isVideoFilePath(name) && index !== movCreditJunk ? [index] : []))
    }
    const mirrorSubMov = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target
      ? mirroredSubStyleMoviePackFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (mirrorSubMov >= 0 && proveFiles([mirrorSubMov]).verdict === 'verified') {
      return chosen([mirrorSubMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirrorSubMov ? [index] : []))
    }
    const firstOvaMovBun = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? firstInTwoWorkOvaMovieBundleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstOvaMovBun >= 0 && proveFiles([firstOvaMovBun]).verdict === 'verified') {
      return chosen([firstOvaMovBun], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstOvaMovBun ? [index] : []))
    }
    const listedParenOva = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? listedParenthesizedOwnSubtitleSingleOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedParenOva >= 0 && proveFiles([listedParenOva]).verdict === 'verified') {
      return chosen([listedParenOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedParenOva ? [index] : []))
    }
    const listedTeaserPv = !filenameVerified && ['ONA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? listedSeasonTeaserPvSingleOnaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedTeaserPv >= 0 && proveFiles([listedTeaserPv]).verdict === 'verified') {
      return chosen([listedTeaserPv], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedTeaserPv ? [index] : []))
    }
    const parentLitOva = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackLiteralOwnTitleOvaSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentLitOva >= 0 && proveFiles([parentLitOva]).verdict === 'verified') {
      return chosen([parentLitOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentLitOva ? [index] : []))
    }
    const dedSpShort = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? dedicatedParentSpecialsExactCountBonusShortRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dedSpShort >= 0 && proveFiles([dedSpShort]).verdict === 'verified') {
      return chosen([dedSpShort], names.flatMap((name, index) => isVideoFilePath(name) && index !== dedSpShort ? [index] : []))
    }
    const yrCompMov = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target
      ? yearDisambiguatedCompilationMovieSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrCompMov >= 0 && proveFiles([yrCompMov]).verdict === 'verified') {
      return chosen([yrCompMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrCompMov ? [index] : []))
    }
    const spShortOva = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackSpecialsSubfolderShortRunWithConfirmedOneEpOvasFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (spShortOva >= 0 && proveFiles([spShortOva]).verdict === 'verified') {
      return chosen([spShortOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== spShortOva ? [index] : []))
    }
    const compOnaJunk = !filenameVerified && ['ONA', 'OVA', 'TV_SHORT'].includes(formatOf(opts.target)) && opts.target
      ? standaloneCompiledOnaWithCreditJunkFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compOnaJunk >= 0 && proveFiles([compOnaJunk]).verdict === 'verified') {
      return chosen([compOnaJunk], names.flatMap((name, index) => isVideoFilePath(name) && index !== compOnaJunk ? [index] : []))
    }
    const parentS1Next = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? parentSeasonOneDeclaredNextEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentS1Next >= 0 && proveFiles([parentS1Next]).verdict === 'verified') {
      return chosen([parentS1Next], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentS1Next ? [index] : []))
    }
    const standaloneOwnSyn = !filenameVerified && ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? standaloneOwnSynonymSingleOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standaloneOwnSyn >= 0 && proveFiles([standaloneOwnSyn]).verdict === 'verified') {
      return chosen([standaloneOwnSyn], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneOwnSyn ? [index] : []))
    }
    const twoEpUnnum = !filenameVerified && ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? twoEpOvaPackUnnumberedFirstFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (twoEpUnnum >= 0 && proveFiles([twoEpUnnum]).verdict === 'verified') {
      return chosen([twoEpUnnum], names.flatMap((name, index) => isVideoFilePath(name) && index !== twoEpUnnum ? [index] : []))
    }
    const singleSpanOva = !filenameVerified && ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? singleVideoExactOwnSpanOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (singleSpanOva >= 0 && proveFiles([singleSpanOva]).verdict === 'verified') {
      return chosen([singleSpanOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== singleSpanOva ? [index] : []))
    }
    const ownOvaExtra = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? ownTitleOvaWithSingleSideStoryExtraRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownOvaExtra >= 0 && proveFiles([ownOvaExtra]).verdict === 'verified') {
      return chosen([ownOvaExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownOvaExtra ? [index] : []))
    }
    const twoPartSp = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? standaloneTwoPartCompiledSpecialsPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (twoPartSp >= 0 && proveFiles([twoPartSp]).verdict === 'verified') {
      return chosen([twoPartSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== twoPartSp ? [index] : []))
    }
    const omakeSingleSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? singleVideoOwnTitleOmakeSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (omakeSingleSp >= 0 && proveFiles([omakeSingleSp]).verdict === 'verified') {
      return chosen([omakeSingleSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== omakeSingleSp ? [index] : []))
    }
    const mirrorSubSeries = !filenameVerified && ['TV', 'TV_SHORT', 'ONA', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? mirroredSubStyleSeriesRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (mirrorSubSeries >= 0 && proveFiles([mirrorSubSeries]).verdict === 'verified') {
      return chosen([mirrorSubSeries], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirrorSubSeries ? [index] : []))
    }
    const distinctSubSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentSpecialsDistinctSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (distinctSubSp >= 0 && proveFiles([distinctSubSp]).verdict === 'verified') {
      return chosen([distinctSubSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== distinctSubSp ? [index] : []))
    }
    const franOvaS00PlusOne = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? listedFranchiseOvaPackCountPlusOneS00RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franOvaS00PlusOne >= 0 && proveFiles([franOvaS00PlusOne]).verdict === 'verified') {
      return chosen([franOvaS00PlusOne], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOvaS00PlusOne ? [index] : []))
    }
    const picDramaPack = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPictureDramaExactCountPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (picDramaPack >= 0 && proveFiles([picDramaPack]).verdict === 'verified') {
      return chosen([picDramaPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== picDramaPack ? [index] : []))
    }
    const preqSeqJoinedOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? prequelPlusSequelJoinedPairSubfolderOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (preqSeqJoinedOva >= 0 && proveFiles([preqSeqJoinedOva]).verdict === 'verified') {
      return chosen([preqSeqJoinedOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSeqJoinedOva ? [index] : []), { joinedFile: true })
    }
    const soleBracketSp = !filenameVerified && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? parentPackSoleBracketedSpPastRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleBracketSp >= 0 && proveFiles([soleBracketSp]).verdict === 'verified') {
      return chosen([soleBracketSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleBracketSp ? [index] : []))
    }
    const aidCountedOva = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? catalogAidParentPackCountedOvaEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (aidCountedOva >= 0 && proveFiles([aidCountedOva]).verdict === 'verified') {
      return chosen([aidCountedOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== aidCountedOva ? [index] : []))
    }
    const ovaChainInst = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? oneEpOvaChainPackNumberedByInstallmentFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaChainInst >= 0 && proveFiles([ovaChainInst]).verdict === 'verified') {
      return chosen([ovaChainInst], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaChainInst ? [index] : []))
    }
    const altTvSingleOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? alternativeTvSingleVideoOwnOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (altTvSingleOva >= 0 && proveFiles([altTvSingleOva]).verdict === 'verified') {
      return chosen([altTvSingleOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== altTvSingleOva ? [index] : []))
    }
    const charSubSp = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackDistinctiveCharSubtitleSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (charSubSp >= 0 && proveFiles([charSubSp]).verdict === 'verified') {
      return chosen([charSubSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== charSubSp ? [index] : []))
    }
    const integralOva = !filenameVerified && ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? standaloneIntegralVersionCompiledOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (integralOva >= 0 && proveFiles([integralOva]).verdict === 'verified') {
      return chosen([integralOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== integralOva ? [index] : []))
    }
    const pluralPromoOna = !filenameVerified && ['ONA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? singleVideoPluralNormalizedPromoOnaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pluralPromoOna >= 0 && proveFiles([pluralPromoOna]).verdict === 'verified') {
      return chosen([pluralPromoOna], names.flatMap((name, index) => isVideoFilePath(name) && index !== pluralPromoOna ? [index] : []))
    }
    const plusOvaSub = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackListedPlusOvaSoleSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (plusOvaSub >= 0 && proveFiles([plusOvaSub]).verdict === 'verified') {
      return chosen([plusOvaSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== plusOvaSub ? [index] : []))
    }
    const seasonSubSlot = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentSeasonSubfolderTvdbSlotExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (seasonSubSlot >= 0 && proveFiles([seasonSubSlot]).verdict === 'verified') {
      return chosen([seasonSubSlot], names.flatMap((name, index) => isVideoFilePath(name) && index !== seasonSubSlot ? [index] : []))
    }
    const anthologyYearRun = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? ovaAnthologyYearQualifiedSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (anthologyYearRun >= 0 && proveFiles([anthologyYearRun]).verdict === 'verified') {
      return chosen([anthologyYearRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthologyYearRun ? [index] : []))
    }
    const aidSingleHead = !filenameVerified && ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? catalogAidMatchedSingleVideoHeadOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (aidSingleHead >= 0 && proveFiles([aidSingleHead]).verdict === 'verified') {
      return chosen([aidSingleHead], names.flatMap((name, index) => isVideoFilePath(name) && index !== aidSingleHead ? [index] : []))
    }
    const extraFolderOva = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackExtraFolderCountedOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (extraFolderOva >= 0 && proveFiles([extraFolderOva]).verdict === 'verified') {
      return chosen([extraFolderOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== extraFolderOva ? [index] : []))
    }
    const listedOvaExRun = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? parentPackListedOvaExNumberedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedOvaExRun >= 0 && proveFiles([listedOvaExRun]).verdict === 'verified') {
      return chosen([listedOvaExRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedOvaExRun ? [index] : []))
    }
    const singleParentSyn = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? singleVideoParentHeadExtraWithOwnSynonymFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (singleParentSyn >= 0 && proveFiles([singleParentSyn]).verdict === 'verified') {
      return chosen([singleParentSyn], names.flatMap((name, index) => isVideoFilePath(name) && index !== singleParentSyn ? [index] : []))
    }
    const soleFranchiseOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? singleVideoSoleFranchiseOvaHeadTagFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleFranchiseOva >= 0 && proveFiles([soleFranchiseOva]).verdict === 'verified') {
      return chosen([soleFranchiseOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleFranchiseOva ? [index] : []))
    }
    const spSubOna = !filenameVerified && formatOf(opts.target) === 'ONA' && opts.target
      ? parentPackSpSubfolderExactOnaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spSubOna >= 0 && proveFiles([spSubOna]).verdict === 'verified') {
      return chosen([spSubOna], names.flatMap((name, index) => isVideoFilePath(name) && index !== spSubOna ? [index] : []))
    }
    const pubBeforeRivalOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? publishedBeforeRivalOvaSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title, releasePublishedAt(opts.candidate, opts)) : -1
    if (pubBeforeRivalOva >= 0 && proveFiles([pubBeforeRivalOva]).verdict === 'verified') {
      return chosen([pubBeforeRivalOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== pubBeforeRivalOva ? [index] : []))
    }
    const zeroIdxSeason = !filenameVerified && ['TV', 'TV_SHORT', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? zeroIndexedExactSeasonRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (zeroIdxSeason >= 0 && proveFiles([zeroIdxSeason]).verdict === 'verified') {
      return chosen([zeroIdxSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== zeroIdxSeason ? [index] : []))
    }
    const movieChainPack = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target
      ? listedMovieChainNumberedPackFile(names, opts.target, opts.candidate?.title) : -1
    if (movieChainPack >= 0 && proveFiles([movieChainPack]).verdict === 'verified') {
      return chosen([movieChainPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== movieChainPack ? [index] : []))
    }
    const aidSubSingle = !filenameVerified && ['OVA', 'SPECIAL', 'MOVIE', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? catalogAidMatchedSubtitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (aidSubSingle >= 0 && proveFiles([aidSubSingle]).verdict === 'verified') {
      return chosen([aidSubSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== aidSubSingle ? [index] : []))
    }
    const franOvaSub = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? franchiseOvaSubfolderExactOwnTitleFile(names, opts.target) : -1
    if (franOvaSub >= 0 && proveFiles([franOvaSub]).verdict === 'verified') {
      return chosen([franOvaSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOvaSub ? [index] : []))
    }
    const franParentSlot = !filenameVerified && selectionOpts.extrasTarget && opts.target
      ? franchisePackParentSpecialSlotFile(names, opts.target) : -1
    if (franParentSlot >= 0 && proveFiles([franParentSlot]).verdict === 'verified') {
      return chosen([franParentSlot], names.flatMap((name, index) => isVideoFilePath(name) && index !== franParentSlot ? [index] : []))
    }
    const nativeExactRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeTitledExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeExactRun >= 0 && proveFiles([nativeExactRun]).verdict === 'verified') {
      return chosen([nativeExactRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeExactRun ? [index] : []))
    }
    const anthSeriesSub = !filenameVerified && opts.target && opts.candidate
      ? anthologyListedSeriesOwnSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (anthSeriesSub >= 0 && proveFiles([anthSeriesSub]).verdict === 'verified') {
      return chosen([anthSeriesSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthSeriesSub ? [index] : []))
    }
    const parentArcSp = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentSubtitledArcSpecialInFranchiseSpecialsFile(names, opts.target) : -1
    if (parentArcSp >= 0 && proveFiles([parentArcSp]).verdict === 'verified') {
      return chosen([parentArcSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentArcSp ? [index] : []))
    }
    const franDistWordSp = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? franchiseSpecialsUniqueDistinctiveOwnWordExtraFile(names, opts.target) : -1
    if (franDistWordSp >= 0 && proveFiles([franDistWordSp]).verdict === 'verified') {
      return chosen([franDistWordSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== franDistWordSp ? [index] : []))
    }
    const parentCntSubExtra = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? parentCountSubfolderUniqueOwnSubtitleExtraFile(names, opts.target) : -1
    if (parentCntSubExtra >= 0 && proveFiles([parentCntSubExtra]).verdict === 'verified') {
      return chosen([parentCntSubExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentCntSubExtra ? [index] : []))
    }
    const parentExtrasOwnSub = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackExtrasUniqueOwnSubtitleFile(names, opts.target, opts.candidate?.title) : -1
    if (parentExtrasOwnSub >= 0 && proveFiles([parentExtrasOwnSub]).verdict === 'verified') {
      return chosen([parentExtrasOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExtrasOwnSub ? [index] : []))
    }
    const extrasRecapElim = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? extrasBundleUniqueRecapAfterEliminatingOtherExtrasFile(names, opts.target) : -1
    if (extrasRecapElim >= 0 && proveFiles([extrasRecapElim]).verdict === 'verified') {
      return chosen([extrasRecapElim], names.flatMap((name, index) => isVideoFilePath(name) && index !== extrasRecapElim ? [index] : []))
    }
    const gekijouTheaterRun = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? standaloneParentSpecialsGekijouTheaterExactCountRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (gekijouTheaterRun >= 0 && proveFiles([gekijouTheaterRun]).verdict === 'verified') {
      return chosen([gekijouTheaterRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== gekijouTheaterRun ? [index] : []))
    }
    const spJoinedPart = !filenameVerified && ['ONA', 'SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackSpSubfolderJoinedOwnSubtitlePartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spJoinedPart >= 0 && proveFiles([spJoinedPart]).verdict === 'verified') {
      return chosen([spJoinedPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== spJoinedPart ? [index] : []))
    }
    const altTvLoneOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target
      ? alternativeTvPackPlusLoneOvaFile(names, opts.target, opts.candidate?.title) : -1
    if (altTvLoneOva >= 0 && proveFiles([altTvLoneOva]).verdict === 'verified') {
      return chosen([altTvLoneOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== altTvLoneOva ? [index] : []))
    }
    const hyphenSubExtra = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target
      ? parentPackHyphenSubnumberedExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (hyphenSubExtra >= 0 && proveFiles([hyphenSubExtra]).verdict === 'verified') {
      return chosen([hyphenSubExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== hyphenSubExtra ? [index] : []))
    }
    const unnumOwnOva = !filenameVerified && ['OVA', 'ONA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target
      ? standaloneListedExactSpanUnnumberedOwnTitleOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (unnumOwnOva >= 0 && proveFiles([unnumOwnOva]).verdict === 'verified') {
      return chosen([unnumOwnOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== unnumOwnOva ? [index] : []))
    }
    const preAirOffSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackPreAirOffsetSpecialsRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (preAirOffSp >= 0 && proveFiles([preAirOffSp]).verdict === 'verified') {
      return chosen([preAirOffSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== preAirOffSp ? [index] : []))
    }
    const chronoFirstLoneSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackChronologicalFirstLoneSpecialFile(names, opts.target) : -1
    if (chronoFirstLoneSp >= 0 && proveFiles([chronoFirstLoneSp]).verdict === 'verified') {
      return chosen([chronoFirstLoneSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== chronoFirstLoneSp ? [index] : []))
    }
    const postSoleEarlierSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackPostSoleEarlierSpecialRunLoneSpecialFile(names, opts.target) : -1
    if (postSoleEarlierSp >= 0 && proveFiles([postSoleEarlierSp]).verdict === 'verified') {
      return chosen([postSoleEarlierSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== postSoleEarlierSp ? [index] : []))
    }
    const parentIntSpEpTitle = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackIntegratedSpecialsOwnEpisodeTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentIntSpEpTitle >= 0 && proveFiles([parentIntSpEpTitle]).verdict === 'verified') {
      return chosen([parentIntSpEpTitle], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentIntSpEpTitle ? [index] : []))
    }
    const parentSpSubLater = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target
      ? parentPackSpSubfolderExactRunWithLaterExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentSpSubLater >= 0 && proveFiles([parentSpSubLater]).verdict === 'verified') {
      return chosen([parentSpSubLater], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSpSubLater ? [index] : []))
    }
    const franchiseS00OwnLit = !filenameVerified && opts.target
      ? franchisePackS00OwnLiteralTitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (franchiseS00OwnLit >= 0 && proveFiles([franchiseS00OwnLit]).verdict === 'verified') {
      return chosen([franchiseS00OwnLit], names.flatMap((name, index) => isVideoFilePath(name) && index !== franchiseS00OwnLit ? [index] : []))
    }
    const earlierPartSpan = !filenameVerified && opts.target
      ? earlierPartCombinedSpanRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (earlierPartSpan >= 0 && proveFiles([earlierPartSpan]).verdict === 'verified') {
      return chosen([earlierPartSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== earlierPartSpan ? [index] : []))
    }
    const moviePrefixedEx = !filenameVerified && opts.target && opts.candidate
      ? moviePrefixedExtraSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (moviePrefixedEx >= 0 && proveFiles([moviePrefixedEx]).verdict === 'verified') {
      return chosen([moviePrefixedEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== moviePrefixedEx ? [index] : []))
    }
    const listedSibBundle = !filenameVerified && opts.target && opts.candidate
      ? listedSiblingBundleOwnSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedSibBundle >= 0 && proveFiles([listedSibBundle]).verdict === 'verified') {
      return chosen([listedSibBundle], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedSibBundle ? [index] : []))
    }
    const otherSerSpSub = !filenameVerified && opts.target
      ? otherSerialPackExactSpecialsSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (otherSerSpSub >= 0 && proveFiles([otherSerSpSub]).verdict === 'verified') {
      return chosen([otherSerSpSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== otherSerSpSub ? [index] : []))
    }
    const charPrefSpanSingle = !filenameVerified && opts.target && opts.candidate
      ? characterPrefixedExactSpanExtraSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (charPrefSpanSingle >= 0 && proveFiles([charPrefSpanSingle]).verdict === 'verified') {
      return chosen([charPrefSpanSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== charPrefSpanSingle ? [index] : []))
    }
    const parentUniqOwnEx = !filenameVerified && opts.target && opts.candidate
      ? parentPackUniqueOwnExtraFile(names, opts.target, opts.candidate?.title) : -1
    if (parentUniqOwnEx >= 0 && proveFiles([parentUniqOwnEx]).verdict === 'verified') {
      return chosen([parentUniqOwnEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentUniqOwnEx ? [index] : []))
    }
    const parentSeasonHalf = !filenameVerified && opts.target
      ? parentSeasonSubfolderHalfEpisodePastParentFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentSeasonHalf >= 0 && proveFiles([parentSeasonHalf]).verdict === 'verified') {
      return chosen([parentSeasonHalf], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSeasonHalf ? [index] : []))
    }
    const flatOwnVsSeq = !filenameVerified && opts.target && opts.candidate
      ? flatMultiSeasonOwnVsSequelTagRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (flatOwnVsSeq >= 0 && proveFiles([flatOwnVsSeq]).verdict === 'verified') {
      return chosen([flatOwnVsSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== flatOwnVsSeq ? [index] : []))
    }
    const otherSeasonHalfOva = !filenameVerified && opts.target && opts.candidate
      ? otherSeasonSubfolderSoleHalfEpisodeOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (otherSeasonHalfOva >= 0 && proveFiles([otherSeasonHalfOva]).verdict === 'verified') {
      return chosen([otherSeasonHalfOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== otherSeasonHalfOva ? [index] : []))
    }
    const movieOrdUniq = !filenameVerified && opts.target && opts.candidate
      ? moviePackOrdinalAndUniqueOwnWordFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movieOrdUniq >= 0 && proveFiles([movieOrdUniq]).verdict === 'verified') {
      return chosen([movieOrdUniq], names.flatMap((name, index) => isVideoFilePath(name) && index !== movieOrdUniq ? [index] : []))
    }
    const anthOwnMovie = !filenameVerified && opts.target && opts.candidate
      ? anthologyListedExactOwnTitleMovieFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (anthOwnMovie >= 0 && proveFiles([anthOwnMovie]).verdict === 'verified') {
      return chosen([anthOwnMovie], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthOwnMovie ? [index] : []))
    }
    const ovaPairNum = !filenameVerified && opts.target && opts.candidate
      ? oneEpOvaPairNumberedLabelPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaPairNum >= 0 && proveFiles([ovaPairNum]).verdict === 'verified') {
      return chosen([ovaPairNum], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaPairNum ? [index] : []))
    }
    const parentSubOwnRun = !filenameVerified && opts.target && opts.candidate
      ? parentPackSpecialsSubfolderOwnSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (parentSubOwnRun >= 0 && proveFiles([parentSubOwnRun]).verdict === 'verified') {
      return chosen([parentSubOwnRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSubOwnRun ? [index] : []))
    }
    const parentTvLoneSp = !filenameVerified && opts.target && opts.candidate
      ? parentPackNumberedTvAndLoneSpecialSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentTvLoneSp >= 0 && proveFiles([parentTvLoneSp]).verdict === 'verified') {
      return chosen([parentTvLoneSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentTvLoneSp ? [index] : []))
    }
    const twoPartMovie = !filenameVerified && opts.target && opts.candidate
      ? twoPartMoviePairNumberedPackFile(names, opts.target, opts.candidate?.title) : -1
    if (twoPartMovie >= 0 && proveFiles([twoPartMovie]).verdict === 'verified') {
      return chosen([twoPartMovie], names.flatMap((name, index) => isVideoFilePath(name) && index !== twoPartMovie ? [index] : []))
    }
    const zeroIdxOva = !filenameVerified && opts.target && opts.candidate
      ? zeroIndexedExactOwnOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (zeroIdxOva >= 0 && proveFiles([zeroIdxOva]).verdict === 'verified') {
      return chosen([zeroIdxOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== zeroIdxOva ? [index] : []))
    }
    const soleCompiledSp = !filenameVerified && opts.target && opts.candidate
      ? soleOwnKindTitledCompiledSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleCompiledSp >= 0 && proveFiles([soleCompiledSp]).verdict === 'verified') {
      return chosen([soleCompiledSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleCompiledSp ? [index] : []))
    }
    const anthNative = !filenameVerified && opts.target && opts.candidate
      ? franchiseAnthologyExactNativeTitleFile(names, opts.target, opts.candidate?.title) : -1
    if (anthNative >= 0 && proveFiles([anthNative]).verdict === 'verified') {
      return chosen([anthNative], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthNative ? [index] : []))
    }
    const mangaPv = !filenameVerified && opts.target && opts.candidate
      ? mangaSpecialPvSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (mangaPv >= 0 && proveFiles([mangaPv]).verdict === 'verified') {
      return chosen([mangaPv], names.flatMap((name, index) => isVideoFilePath(name) && index !== mangaPv ? [index] : []))
    }
    const mkOrdRun = !filenameVerified && opts.target && opts.candidate
      ? mkOrdinalCollectionRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (mkOrdRun >= 0 && proveFiles([mkOrdRun]).verdict === 'verified') {
      return chosen([mkOrdRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== mkOrdRun ? [index] : []))
    }
    const headPromoFull = !filenameVerified && opts.target && opts.candidate
      ? singleVideoHeadPromoFullVersionFile(names, opts.target, opts.candidate?.title) : -1
    if (headPromoFull >= 0 && proveFiles([headPromoFull]).verdict === 'verified') {
      return chosen([headPromoFull], names.flatMap((name, index) => isVideoFilePath(name) && index !== headPromoFull ? [index] : []))
    }
    const movieShortOwn = !filenameVerified && opts.target && opts.candidate
      ? movieShortOwnTitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (movieShortOwn >= 0 && proveFiles([movieShortOwn]).verdict === 'verified') {
      return chosen([movieShortOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== movieShortOwn ? [index] : []))
    }
    const relShortAnime = !filenameVerified && opts.target && opts.candidate
      ? relatedSerialShortAnimeSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (relShortAnime >= 0 && proveFiles([relShortAnime]).verdict === 'verified') {
      return chosen([relShortAnime], names.flatMap((name, index) => isVideoFilePath(name) && index !== relShortAnime ? [index] : []))
    }
    const preqOvaExtra = !filenameVerified && opts.target && opts.candidate
      ? prequelOvaExtraSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (preqOvaExtra >= 0 && proveFiles([preqOvaExtra]).verdict === 'verified') {
      return chosen([preqOvaExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqOvaExtra ? [index] : []))
    }
    const tvOrdRun = !filenameVerified && opts.target && opts.candidate
      ? franchiseTvOrdinalSeasonExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (tvOrdRun >= 0 && proveFiles([tvOrdRun]).verdict === 'verified') {
      return chosen([tvOrdRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== tvOrdRun ? [index] : []))
    }
    const sameYrOvaPlus1 = !filenameVerified && opts.target && opts.candidate
      ? parentPackSameYearNamedOvaCountedOnPlusOneFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (sameYrOvaPlus1 >= 0 && proveFiles([sameYrOvaPlus1]).verdict === 'verified') {
      return chosen([sameYrOvaPlus1], names.flatMap((name, index) => isVideoFilePath(name) && index !== sameYrOvaPlus1 ? [index] : []))
    }
    const preqInlineSp = !filenameVerified && opts.target && opts.candidate
      ? prequelSerialPackInlineSpecialsRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqInlineSp >= 0 && proveFiles([preqInlineSp]).verdict === 'verified') {
      return chosen([preqInlineSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqInlineSp ? [index] : []))
    }
    const bridgeOva = !filenameVerified && opts.target && opts.candidate
      ? bridgeOvaInPrequelYearPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bridgeOva >= 0 && proveFiles([bridgeOva]).verdict === 'verified') {
      return chosen([bridgeOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== bridgeOva ? [index] : []))
    }
    const ownEpSynPack = !filenameVerified && opts.target && opts.candidate
      ? ownEpisodeSynonymsPerFilePackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownEpSynPack >= 0 && proveFiles([ownEpSynPack]).verdict === 'verified') {
      return chosen([ownEpSynPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownEpSynPack ? [index] : []))
    }
    const parentVarOwnSub = !filenameVerified && opts.target && opts.candidate
      ? parentHeadVariantUniqueOwnSubtitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (parentVarOwnSub >= 0 && proveFiles([parentVarOwnSub]).verdict === 'verified') {
      return chosen([parentVarOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentVarOwnSub ? [index] : []))
    }
    const listedExSubRun = !filenameVerified && opts.target && opts.candidate
      ? listedExtraSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (listedExSubRun >= 0 && proveFiles([listedExSubRun]).verdict === 'verified') {
      return chosen([listedExSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== listedExSubRun ? [index] : []))
    }
    const cjkFullComp = !filenameVerified && opts.target && opts.candidate
      ? cjkFullCountCompiledExtraSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (cjkFullComp >= 0 && proveFiles([cjkFullComp]).verdict === 'verified') {
      return chosen([cjkFullComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== cjkFullComp ? [index] : []))
    }
    const mirrorOneEp = !filenameVerified && opts.target && opts.candidate
      ? mirroredGroupCopiesOneEpExtraFile(names, opts.target, opts.candidate?.title) : -1
    if (mirrorOneEp >= 0 && proveFiles([mirrorOneEp]).verdict === 'verified') {
      return chosen([mirrorOneEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirrorOneEp ? [index] : []))
    }
    const colonHeadSub = !filenameVerified && opts.target && opts.candidate
      ? colonHeadUniqueSubSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (colonHeadSub >= 0 && proveFiles([colonHeadSub]).verdict === 'verified') {
      return chosen([colonHeadSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonHeadSub ? [index] : []))
    }
    const wordBagSub = !filenameVerified && opts.target && opts.candidate
      ? singleVideoWordBagOwnSubtitleFile(names, opts.target, opts.candidate?.title) : -1
    if (wordBagSub >= 0 && proveFiles([wordBagSub]).verdict === 'verified') {
      return chosen([wordBagSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== wordBagSub ? [index] : []))
    }
    const anthProjSingle = !filenameVerified && opts.target && opts.candidate
      ? anthologyProjectSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (anthProjSingle >= 0 && proveFiles([anthProjSingle]).verdict === 'verified') {
      return chosen([anthProjSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthProjSingle ? [index] : []))
    }
    const compiledTwoPartMov = !filenameVerified && opts.target && opts.candidate
      ? compiledTwoPartMovieSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (compiledTwoPartMov >= 0 && proveFiles([compiledTwoPartMov]).verdict === 'verified') {
      return chosen([compiledTwoPartMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== compiledTwoPartMov ? [index] : []))
    }
    const unairedNextEpExtra = !filenameVerified && opts.target && opts.candidate
      ? unairedNextEpOwnTitledExtraSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (unairedNextEpExtra >= 0 && proveFiles([unairedNextEpExtra]).verdict === 'verified') {
      return chosen([unairedNextEpExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== unairedNextEpExtra ? [index] : []))
    }
    const parOvaExactSp = !filenameVerified && opts.target && opts.candidate
      ? parentOvaSpanPlusExactSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parOvaExactSp >= 0 && proveFiles([parOvaExactSp]).verdict === 'verified') {
      return chosen([parOvaExactSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parOvaExactSp ? [index] : []))
    }
    const splitPartCont = !filenameVerified && opts.target && opts.candidate
      ? splitPartContinuousSpanRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (splitPartCont >= 0 && proveFiles([splitPartCont]).verdict === 'verified') {
      return chosen([splitPartCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== splitPartCont ? [index] : []))
    }
    const nativeGlossedRun = !filenameVerified && opts.target && opts.candidate
      ? nativeGlossedListingExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeGlossedRun >= 0 && proveFiles([nativeGlossedRun]).verdict === 'verified') {
      return chosen([nativeGlossedRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeGlossedRun ? [index] : []))
    }
    const ownListedHalfSp = !filenameVerified && opts.target && opts.candidate
      ? ownListedHalfEpisodeSpecialsPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownListedHalfSp >= 0 && proveFiles([ownListedHalfSp]).verdict === 'verified') {
      return chosen([ownListedHalfSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownListedHalfSp ? [index] : []))
    }
    const parNumSp = !filenameVerified && opts.target && opts.candidate
      ? parentPackNumberedSeasonSubfolderExactSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parNumSp >= 0 && proveFiles([parNumSp]).verdict === 'verified') {
      return chosen([parNumSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parNumSp ? [index] : []))
    }
    const seaNatGloss = !filenameVerified && opts.target && opts.candidate
      ? seasonSubfolderNativeGlossedExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seaNatGloss >= 0 && proveFiles([seaNatGloss]).verdict === 'verified') {
      return chosen([seaNatGloss], names.flatMap((name, index) => isVideoFilePath(name) && index !== seaNatGloss ? [index] : []))
    }
    const franSubContig = !filenameVerified && opts.target && opts.candidate
      ? franchisePackOwnSubtitleContiguousSeriesRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSubContig >= 0 && proveFiles([franSubContig]).verdict === 'verified') {
      return chosen([franSubContig], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSubContig ? [index] : []))
    }
    const singleCompSeason = !filenameVerified && opts.target && opts.candidate
      ? singleVideoCompiledSeasonSpanFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (singleCompSeason >= 0 && proveFiles([singleCompSeason]).verdict === 'verified') {
      return chosen([singleCompSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== singleCompSeason ? [index] : []))
    }
    const franTitledSub = !filenameVerified && opts.target && opts.candidate
      ? franchisePackTitledOwnSubtitleFolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franTitledSub >= 0 && proveFiles([franTitledSub]).verdict === 'verified') {
      return chosen([franTitledSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== franTitledSub ? [index] : []))
    }
    const stdNatPart = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeGlossedPartRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (stdNatPart >= 0 && proveFiles([stdNatPart]).verdict === 'verified') {
      return chosen([stdNatPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== stdNatPart ? [index] : []))
    }
    const singleCompOva = !filenameVerified && opts.target && opts.candidate
      ? singleVideoCompiledStandaloneOvaSpanFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (singleCompOva >= 0 && proveFiles([singleCompOva]).verdict === 'verified') {
      return chosen([singleCompOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== singleCompOva ? [index] : []))
    }
    const parSeasonExtra = !filenameVerified && opts.target && opts.candidate
      ? parentSeasonExtrasSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parSeasonExtra >= 0 && proveFiles([parSeasonExtra]).verdict === 'verified') {
      return chosen([parSeasonExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== parSeasonExtra ? [index] : []))
    }
    const preqSeasonSub = !filenameVerified && opts.target && opts.candidate
      ? prequelCountedSeasonSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqSeasonSub >= 0 && proveFiles([preqSeasonSub]).verdict === 'verified') {
      return chosen([preqSeasonSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSeasonSub ? [index] : []))
    }
    const natPartPart = !filenameVerified && opts.target && opts.candidate
      ? nativeGlossedPartNumeralExactPartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (natPartPart >= 0 && proveFiles([natPartPart]).verdict === 'verified') {
      return chosen([natPartPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== natPartPart ? [index] : []))
    }
    const seaNumPack = !filenameVerified && opts.target && opts.candidate
      ? seasonNumeralPackExactTitledRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seaNumPack >= 0 && proveFiles([seaNumPack]).verdict === 'verified') {
      return chosen([seaNumPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== seaNumPack ? [index] : []))
    }
    const preqOnaS01 = !filenameVerified && opts.target && opts.candidate
      ? prequelTvPlusOnaContinuationS01PackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqOnaS01 >= 0 && proveFiles([preqOnaS01]).verdict === 'verified') {
      return chosen([preqOnaS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqOnaS01 ? [index] : []))
    }
    const dualColonMov = !filenameVerified && opts.target && opts.candidate
      ? standaloneDualColonHeadMovieSegmentsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dualColonMov >= 0 && proveFiles([dualColonMov]).verdict === 'verified') {
      return chosen([dualColonMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== dualColonMov ? [index] : []))
    }
    const wordPermRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneWordPermutationExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (wordPermRun >= 0 && proveFiles([wordPermRun]).verdict === 'verified') {
      return chosen([wordPermRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== wordPermRun ? [index] : []))
    }
    const offsetS00Pack = !filenameVerified && opts.target && opts.candidate
      ? ownTitledOffsetSeasonZeroSpanPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (offsetS00Pack >= 0 && proveFiles([offsetS00Pack]).verdict === 'verified') {
      return chosen([offsetS00Pack], names.flatMap((name, index) => isVideoFilePath(name) && index !== offsetS00Pack ? [index] : []))
    }
    const trailSpRun = !filenameVerified && opts.target && opts.candidate
      ? parentPackNumberedTrailingSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (trailSpRun >= 0 && proveFiles([trailSpRun]).verdict === 'verified') {
      return chosen([trailSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== trailSpRun ? [index] : []))
    }
    const soleExSingle = !filenameVerified && opts.target && opts.candidate
      ? soleParentExEpisodeSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleExSingle >= 0 && proveFiles([soleExSingle]).verdict === 'verified') {
      return chosen([soleExSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleExSingle ? [index] : []))
    }
    const nativeMovSub = !filenameVerified && opts.target && opts.candidate
      ? nativeTitledMovieDirectRootSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeMovSub >= 0 && proveFiles([nativeMovSub]).verdict === 'verified') {
      return chosen([nativeMovSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeMovSub ? [index] : []))
    }
    const decOwnSyn = !filenameVerified && opts.target && opts.candidate
      ? singleVideoDeclaredDecimalEpisodeOwnSynonymFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (decOwnSyn >= 0 && proveFiles([decOwnSyn]).verdict === 'verified') {
      return chosen([decOwnSyn], names.flatMap((name, index) => isVideoFilePath(name) && index !== decOwnSyn ? [index] : []))
    }
    const natCmOna = !filenameVerified && opts.target && opts.candidate
      ? soleNativeTitledCmOnaSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (natCmOna >= 0 && proveFiles([natCmOna]).verdict === 'verified') {
      return chosen([natCmOna], names.flatMap((name, index) => isVideoFilePath(name) && index !== natCmOna ? [index] : []))
    }
    const primOvaS01 = !filenameVerified && opts.target && opts.candidate
      ? primaryMultiEpOvaSeasonOneExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (primOvaS01 >= 0 && proveFiles([primOvaS01]).verdict === 'verified') {
      return chosen([primOvaS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== primOvaS01 ? [index] : []))
    }
    const franOwnOva = !filenameVerified && opts.target && opts.candidate
      ? franchiseHeadPrefixedOwnOvaSubfolderOrSingleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franOwnOva >= 0 && proveFiles([franOwnOva]).verdict === 'verified') {
      return chosen([franOwnOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOwnOva ? [index] : []))
    }
    const movLitSp = !filenameVerified && opts.target && opts.candidate
      ? movieLiterallyNamedSpecialSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movLitSp >= 0 && proveFiles([movLitSp]).verdict === 'verified') {
      return chosen([movLitSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== movLitSp ? [index] : []))
    }
    const chapSplit = !filenameVerified && opts.target && opts.candidate
      ? firstWorkCombinedSequelChapterSplitPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chapSplit >= 0 && proveFiles([chapSplit]).verdict === 'verified') {
      return chosen([chapSplit], names.flatMap((name, index) => isVideoFilePath(name) && index !== chapSplit ? [index] : []))
    }
    const romSpSingle = !filenameVerified && opts.target && opts.candidate
      ? listedOwnSeasonSpecialRomanNumeralSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (romSpSingle >= 0 && proveFiles([romSpSingle]).verdict === 'verified') {
      return chosen([romSpSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== romSpSingle ? [index] : []))
    }
    const oneInsS00 = !filenameVerified && opts.target && opts.candidate
      ? singleVideoOneWordInsertedOwnSubtitleS00File(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (oneInsS00 >= 0 && proveFiles([oneInsS00]).verdict === 'verified') {
      return chosen([oneInsS00], names.flatMap((name, index) => isVideoFilePath(name) && index !== oneInsS00 ? [index] : []))
    }
    const movFixDup = !filenameVerified && opts.target && opts.candidate
      ? standaloneMovieFixedVsOriginalDuplicateFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movFixDup >= 0 && proveFiles([movFixDup]).verdict === 'verified') {
      return chosen([movFixDup], names.flatMap((name, index) => isVideoFilePath(name) && index !== movFixDup ? [index] : []))
    }
    const biFullShort = !filenameVerified && opts.target && opts.candidate
      ? bilingualFullFolderShortHeadExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (biFullShort >= 0 && proveFiles([biFullShort]).verdict === 'verified') {
      return chosen([biFullShort], names.flatMap((name, index) => isVideoFilePath(name) && index !== biFullShort ? [index] : []))
    }
    const flatS1Unsuf = !filenameVerified && opts.target && opts.candidate
      ? flatMultiSeasonFirstSeasonUnsuffixedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (flatS1Unsuf >= 0 && proveFiles([flatS1Unsuf]).verdict === 'verified') {
      return chosen([flatS1Unsuf], names.flatMap((name, index) => isVideoFilePath(name) && index !== flatS1Unsuf ? [index] : []))
    }
    const ovaRomSub = !filenameVerified && opts.target && opts.candidate
      ? prequelOvaVsRomanTwoSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaRomSub >= 0 && proveFiles([ovaRomSub]).verdict === 'verified') {
      return chosen([ovaRomSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaRomSub ? [index] : []))
    }
    const mirRomSp = !filenameVerified && opts.target && opts.candidate
      ? mirroredResolutionRomanEpisodeSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (mirRomSp >= 0 && proveFiles([mirRomSp]).verdict === 'verified') {
      return chosen([mirRomSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirRomSp ? [index] : []))
    }
    const ovaS1Arc = !filenameVerified && opts.target && opts.candidate
      ? firstInOvaChainSeasonOneOwnArcRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaS1Arc >= 0 && proveFiles([ovaS1Arc]).verdict === 'verified') {
      return chosen([ovaS1Arc], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaS1Arc ? [index] : []))
    }
    const movNextYr = !filenameVerified && opts.target && opts.candidate
      ? standaloneMovieNextYearReleaseFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movNextYr >= 0 && proveFiles([movNextYr]).verdict === 'verified') {
      return chosen([movNextYr], names.flatMap((name, index) => isVideoFilePath(name) && index !== movNextYr ? [index] : []))
    }
    const closeAsideEx = !filenameVerified && opts.target && opts.candidate
      ? closingAsideUniqueSubtitleSingleExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (closeAsideEx >= 0 && proveFiles([closeAsideEx]).verdict === 'verified') {
      return chosen([closeAsideEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== closeAsideEx ? [index] : []))
    }
    const altCntOwn = !filenameVerified && opts.target && opts.candidate
      ? exactOwnCountDisambiguatesAlternativeOwnerRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (altCntOwn >= 0 && proveFiles([altCntOwn]).verdict === 'verified') {
      return chosen([altCntOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== altCntOwn ? [index] : []))
    }
    const bundOwnEx = !filenameVerified && opts.target && opts.candidate
      ? bundledOwnSpanPlusExtrasExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bundOwnEx >= 0 && proveFiles([bundOwnEx]).verdict === 'verified') {
      return chosen([bundOwnEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== bundOwnEx ? [index] : []))
    }
    const candPreHead = !filenameVerified && opts.target && opts.candidate
      ? verifiedCandidatePreDashHeadExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (candPreHead >= 0 && proveFiles([candPreHead]).verdict === 'verified') {
      return chosen([candPreHead], names.flatMap((name, index) => isVideoFilePath(name) && index !== candPreHead ? [index] : []))
    }
    const seqOwnSub = !filenameVerified && opts.target && opts.candidate
      ? sequelOwnTitledSeasonSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqOwnSub >= 0 && proveFiles([seqOwnSub]).verdict === 'verified') {
      return chosen([seqOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqOwnSub ? [index] : []))
    }
    const movPlusEx = !filenameVerified && opts.target && opts.candidate
      ? moviePlusExtrasBundleExactFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movPlusEx >= 0 && proveFiles([movPlusEx]).verdict === 'verified') {
      return chosen([movPlusEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== movPlusEx ? [index] : []))
    }
    const bundSeqPack = !filenameVerified && opts.target && opts.candidate
      ? bundledFirstWorkAndDirectSequelPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bundSeqPack >= 0 && proveFiles([bundSeqPack]).verdict === 'verified') {
      return chosen([bundSeqPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== bundSeqPack ? [index] : []))
    }
    const msCloseMark = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonOwnClosingMarkSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (msCloseMark >= 0 && proveFiles([msCloseMark]).verdict === 'verified') {
      return chosen([msCloseMark], names.flatMap((name, index) => isVideoFilePath(name) && index !== msCloseMark ? [index] : []))
    }
    const chain3Part = !filenameVerified && opts.target && opts.candidate
      ? sharedHeadThreePartContinuousChainPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chain3Part >= 0 && proveFiles([chain3Part]).verdict === 'verified') {
      return chosen([chain3Part], names.flatMap((name, index) => isVideoFilePath(name) && index !== chain3Part ? [index] : []))
    }
    const gluedSeas = !filenameVerified && opts.target && opts.candidate
      ? gluedSeasonWordEpisodeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (gluedSeas >= 0 && proveFiles([gluedSeas]).verdict === 'verified') {
      return chosen([gluedSeas], names.flatMap((name, index) => isVideoFilePath(name) && index !== gluedSeas ? [index] : []))
    }
    const franSoleOva = !filenameVerified && opts.target && opts.candidate
      ? franchisePackSoleOwnTitleKindVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSoleOva >= 0 && proveFiles([franSoleOva]).verdict === 'verified') {
      return chosen([franSoleOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSoleOva ? [index] : []))
    }
    const seqSxeSub = !filenameVerified && opts.target && opts.candidate
      ? sequelSeasonSubfolderExplicitSxeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqSxeSub >= 0 && proveFiles([seqSxeSub]).verdict === 'verified') {
      return chosen([seqSxeSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqSxeSub ? [index] : []))
    }
    const parDistSub = !filenameVerified && opts.target && opts.candidate
      ? parentTitlePlusDistinctiveOwnWordSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parDistSub >= 0 && proveFiles([parDistSub]).verdict === 'verified') {
      return chosen([parDistSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parDistSub ? [index] : []))
    }
    const disjPart = !filenameVerified && opts.target && opts.candidate
      ? ownLiteralDisjointRangePartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (disjPart >= 0 && proveFiles([disjPart]).verdict === 'verified') {
      return chosen([disjPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== disjPart ? [index] : []))
    }
    const bridgeS2 = !filenameVerified && opts.target && opts.candidate
      ? bridgeSpecialSequelSeasonTwoPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bridgeS2 >= 0 && proveFiles([bridgeS2]).verdict === 'verified') {
      return chosen([bridgeS2], names.flatMap((name, index) => isVideoFilePath(name) && index !== bridgeS2 ? [index] : []))
    }
    const franMov = !filenameVerified && opts.target && opts.candidate
      ? franchisePackSoleOwnMovieVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franMov >= 0 && proveFiles([franMov]).verdict === 'verified') {
      return chosen([franMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== franMov ? [index] : []))
    }
    const splitS1 = !filenameVerified && opts.target && opts.candidate
      ? prequelSplitCourCombinedSeasonOnePackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (splitS1 >= 0 && proveFiles([splitS1]).verdict === 'verified') {
      return chosen([splitS1], names.flatMap((name, index) => isVideoFilePath(name) && index !== splitS1 ? [index] : []))
    }
    const twoPair = !filenameVerified && opts.target && opts.candidate
      ? bundledTwoWorkExactOwnPairFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (twoPair >= 0 && proveFiles([twoPair]).verdict === 'verified') {
      return chosen([twoPair], names.flatMap((name, index) => isVideoFilePath(name) && index !== twoPair ? [index] : []))
    }
    const oneParSp = !filenameVerified && opts.target && opts.candidate
      ? oneEpParentPlusSoleKindSpecialPairFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (oneParSp >= 0 && proveFiles([oneParSp]).verdict === 'verified') {
      return chosen([oneParSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== oneParSp ? [index] : []))
    }
    const flatSplit = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonAndDirectSequelFlatSplitPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (flatSplit >= 0 && proveFiles([flatSplit]).verdict === 'verified') {
      return chosen([flatSplit], names.flatMap((name, index) => isVideoFilePath(name) && index !== flatSplit ? [index] : []))
    }
    const yearMovHead = !filenameVerified && opts.target && opts.candidate
      ? soleFranchiseYearMovieHeadSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yearMovHead >= 0 && proveFiles([yearMovHead]).verdict === 'verified') {
      return chosen([yearMovHead], names.flatMap((name, index) => isVideoFilePath(name) && index !== yearMovHead ? [index] : []))
    }
    const franContAbs = !filenameVerified && opts.target && opts.candidate
      ? franchiseContinuousAbsoluteRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franContAbs >= 0 && proveFiles([franContAbs]).verdict === 'verified') {
      return chosen([franContAbs], names.flatMap((name, index) => isVideoFilePath(name) && index !== franContAbs ? [index] : []))
    }
    const symSeqS2 = !filenameVerified && opts.target && opts.candidate
      ? symbolSuffixedDirectSequelSeasonTwoPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (symSeqS2 >= 0 && proveFiles([symSeqS2]).verdict === 'verified') {
      return chosen([symSeqS2], names.flatMap((name, index) => isVideoFilePath(name) && index !== symSeqS2 ? [index] : []))
    }
    const dedMovSub = !filenameVerified && opts.target && opts.candidate
      ? franchisePackDedicatedMovieSubfolderSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dedMovSub >= 0 && proveFiles([dedMovSub]).verdict === 'verified') {
      return chosen([dedMovSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== dedMovSub ? [index] : []))
    }
    const arcAbsSpan = !filenameVerified && opts.target && opts.candidate
      ? arcRangeSubfolderExactAbsoluteSpanFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (arcAbsSpan >= 0 && proveFiles([arcAbsSpan]).verdict === 'verified') {
      return chosen([arcAbsSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== arcAbsSpan ? [index] : []))
    }
    const spMainSubclips = !filenameVerified && opts.target && opts.candidate
      ? parentPackSpSubfolderExactMainSpWithSubclipsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spMainSubclips >= 0 && proveFiles([spMainSubclips]).verdict === 'verified') {
      return chosen([spMainSubclips], names.flatMap((name, index) => isVideoFilePath(name) && index !== spMainSubclips ? [index] : []))
    }
    const parenSpanPack = !filenameVerified && opts.target && opts.candidate
      ? ownLiteralParenNumberedSpanPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parenSpanPack >= 0 && proveFiles([parenSpanPack]).verdict === 'verified') {
      return chosen([parenSpanPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== parenSpanPack ? [index] : []))
    }
    const nativeTvMov = !filenameVerified && opts.target && opts.candidate
      ? nativeTvPlusMovieBoxSoleTheatricalFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeTvMov >= 0 && proveFiles([nativeTvMov]).verdict === 'verified') {
      return chosen([nativeTvMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeTvMov ? [index] : []))
    }
    const s01DualSub = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonFirstSeasonSubfolderBareS01DualNumFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s01DualSub >= 0 && proveFiles([s01DualSub]).verdict === 'verified') {
      return chosen([s01DualSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== s01DualSub ? [index] : []))
    }
    const seqOvaTitled = !filenameVerified && opts.target && opts.candidate
      ? sequelTvPlusOvaPackSoleTitledOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqOvaTitled >= 0 && proveFiles([seqOvaTitled]).verdict === 'verified') {
      return chosen([seqOvaTitled], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqOvaTitled ? [index] : []))
    }
    const laterParOva = !filenameVerified && opts.target && opts.candidate
      ? laterSeasonParentOvaInMultiSeasonPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (laterParOva >= 0 && proveFiles([laterParOva]).verdict === 'verified') {
      return chosen([laterParOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== laterParOva ? [index] : []))
    }
    const yrDistSingle = !filenameVerified && opts.target && opts.candidate
      ? singleVideoPremiereYearDistinctiveWordsExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrDistSingle >= 0 && proveFiles([yrDistSingle]).verdict === 'verified') {
      return chosen([yrDistSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrDistSingle ? [index] : []))
    }
    const ownSubUnif = !filenameVerified && opts.target && opts.candidate
      ? ownExactTitleSubfolderUniformEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSubUnif >= 0 && proveFiles([ownSubUnif]).verdict === 'verified') {
      return chosen([ownSubUnif], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSubUnif ? [index] : []))
    }
    const ownAcroMain = !filenameVerified && opts.target && opts.candidate
      ? ownTitleSpanPackAcronymMainRunExcludingSSpecialsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownAcroMain >= 0 && proveFiles([ownAcroMain]).verdict === 'verified') {
      return chosen([ownAcroMain], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownAcroMain ? [index] : []))
    }
    const seasonDashSub = !filenameVerified && opts.target && opts.candidate
      ? franchisePackSeasonNumberDashOwnSubtitleSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seasonDashSub >= 0 && proveFiles([seasonDashSub]).verdict === 'verified') {
      return chosen([seasonDashSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seasonDashSub ? [index] : []))
    }
    const colonHeadPack = !filenameVerified && opts.target && opts.candidate
      ? standaloneTvColonHeadExactRunInPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (colonHeadPack >= 0 && proveFiles([colonHeadPack]).verdict === 'verified') {
      return chosen([colonHeadPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonHeadPack ? [index] : []))
    }
    const movVsPilot = !filenameVerified && opts.target && opts.candidate
      ? mainMovieVsPilotOrShortRivalSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movVsPilot >= 0 && proveFiles([movVsPilot]).verdict === 'verified') {
      return chosen([movVsPilot], names.flatMap((name, index) => isVideoFilePath(name) && index !== movVsPilot ? [index] : []))
    }
    const parMovOrdSp = !filenameVerified && opts.target && opts.candidate
      ? parentMovieIdentifiedOrdinalSpecialInFranchisePackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parMovOrdSp >= 0 && proveFiles([parMovOrdSp]).verdict === 'verified') {
      return chosen([parMovOrdSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parMovOrdSp ? [index] : []))
    }
    const chronoOvaS00 = !filenameVerified && opts.target && opts.candidate
      ? chronologicalMultiOvaTotalSumS00RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chronoOvaS00 >= 0 && proveFiles([chronoOvaS00]).verdict === 'verified') {
      return chosen([chronoOvaS00], names.flatMap((name, index) => isVideoFilePath(name) && index !== chronoOvaS00 ? [index] : []))
    }
    const compOvaSingle = !filenameVerified && opts.target && opts.candidate
      ? standaloneCompiledMultiEpOvaExactTitleYearSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compOvaSingle >= 0 && proveFiles([compOvaSingle]).verdict === 'verified') {
      return chosen([compOvaSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== compOvaSingle ? [index] : []))
    }
    const ownFullRootHead = !filenameVerified && opts.target && opts.candidate
      ? ownUniqueFullTitleRootFolderHeadExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownFullRootHead >= 0 && proveFiles([ownFullRootHead]).verdict === 'verified') {
      return chosen([ownFullRootHead], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownFullRootHead ? [index] : []))
    }
    const compUniqueExtra = !filenameVerified && opts.target && opts.candidate
      ? compiledMultiEpExtraExactUniqueTitleSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compUniqueExtra >= 0 && proveFiles([compUniqueExtra]).verdict === 'verified') {
      return chosen([compUniqueExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== compUniqueExtra ? [index] : []))
    }
    const pairedSxe = !filenameVerified && opts.target && opts.candidate
      ? ownTitleSubfolderPairedSxeSpanRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pairedSxe >= 0 && proveFiles([pairedSxe]).verdict === 'verified') {
      return chosen([pairedSxe], names.flatMap((name, index) => isVideoFilePath(name) && index !== pairedSxe ? [index] : []))
    }
    const seqS02Uniq = !filenameVerified && opts.target && opts.candidate
      ? directSequelSeasonTwoUniqueTitleExactS02RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqS02Uniq >= 0 && proveFiles([seqS02Uniq]).verdict === 'verified') {
      return chosen([seqS02Uniq], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqS02Uniq ? [index] : []))
    }
    const dedOvaSub = !filenameVerified && opts.target && opts.candidate
      ? franchisePackDedicatedOvaSubfolderExactCountOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dedOvaSub >= 0 && proveFiles([dedOvaSub]).verdict === 'verified') {
      return chosen([dedOvaSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== dedOvaSub ? [index] : []))
    }
    const tvPlusOvaOn = !filenameVerified && opts.target && opts.candidate
      ? standaloneTvPlusDirectOvaCountedOnExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (tvPlusOvaOn >= 0 && proveFiles([tvPlusOvaOn]).verdict === 'verified') {
      return chosen([tvPlusOvaOn], names.flatMap((name, index) => isVideoFilePath(name) && index !== tvPlusOvaOn ? [index] : []))
    }
    const seqBareSxe = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonSequelSubfolderBareSxeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqBareSxe >= 0 && proveFiles([seqBareSxe]).verdict === 'verified') {
      return chosen([seqBareSxe], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqBareSxe ? [index] : []))
    }
    const verSpanSpace = !filenameVerified && opts.target && opts.candidate
      ? verifiedExactSpanPackSpaceNumberedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (verSpanSpace >= 0 && proveFiles([verSpanSpace]).verdict === 'verified') {
      return chosen([verSpanSpace], names.flatMap((name, index) => isVideoFilePath(name) && index !== verSpanSpace ? [index] : []))
    }
    const pipeMovieLeaf = !filenameVerified && opts.target && opts.candidate
      ? verifiedSingleMovieCandidatePipeTranslatedLeafFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pipeMovieLeaf >= 0 && proveFiles([pipeMovieLeaf]).verdict === 'verified') {
      return chosen([pipeMovieLeaf], names.flatMap((name, index) => isVideoFilePath(name) && index !== pipeMovieLeaf ? [index] : []))
    }
    const flatYearPart = !filenameVerified && opts.target && opts.candidate
      ? flatMultiSeasonYearPartitionedExactRunsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (flatYearPart >= 0 && proveFiles([flatYearPart]).verdict === 'verified') {
      return chosen([flatYearPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== flatYearPart ? [index] : []))
    }
    const bundledMsSub = !filenameVerified && opts.target && opts.candidate
      ? bundledMultiSeasonOwnSeasonSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bundledMsSub >= 0 && proveFiles([bundledMsSub]).verdict === 'verified') {
      return chosen([bundledMsSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== bundledMsSub ? [index] : []))
    }
    const laterParentSole = !filenameVerified && opts.target && opts.candidate
      ? laterSeasonParentSoleExtraWordMatchedInSeasonFolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (laterParentSole >= 0 && proveFiles([laterParentSole]).verdict === 'verified') {
      return chosen([laterParentSole], names.flatMap((name, index) => isVideoFilePath(name) && index !== laterParentSole ? [index] : []))
    }
    const yrMainSeries = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredTvMainSeriesSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrMainSeries >= 0 && proveFiles([yrMainSeries]).verdict === 'verified') {
      return chosen([yrMainSeries], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrMainSeries ? [index] : []))
    }
    const homExtraCnt = !filenameVerified && opts.target && opts.candidate
      ? exactCountUniqueAmongHomonymousExtrasPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (homExtraCnt >= 0 && proveFiles([homExtraCnt]).verdict === 'verified') {
      return chosen([homExtraCnt], names.flatMap((name, index) => isVideoFilePath(name) && index !== homExtraCnt ? [index] : []))
    }
    const movRootExtras = !filenameVerified && opts.target && opts.candidate
      ? movieSoleRootVideoBesideExtrasSubfolderMatchingCandidateFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movRootExtras >= 0 && proveFiles([movRootExtras]).verdict === 'verified') {
      return chosen([movRootExtras], names.flatMap((name, index) => isVideoFilePath(name) && index !== movRootExtras ? [index] : []))
    }
    const wordBagExact = !filenameVerified && opts.target && opts.candidate
      ? uniqueOwnCandidateWordBagPrefixExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (wordBagExact >= 0 && proveFiles([wordBagExact]).verdict === 'verified') {
      return chosen([wordBagExact], names.flatMap((name, index) => isVideoFilePath(name) && index !== wordBagExact ? [index] : []))
    }
    const cjkSpSingle = !filenameVerified && opts.target && opts.candidate
      ? cjkOwnSpecialHeadDashSpSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (cjkSpSingle >= 0 && proveFiles([cjkSpSingle]).verdict === 'verified') {
      return chosen([cjkSpSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== cjkSpSingle ? [index] : []))
    }
    const spanShortPrefix = !filenameVerified && opts.target && opts.candidate
      ? verifiedExactSpanPackShortenedOwnPrefixRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spanShortPrefix >= 0 && proveFiles([spanShortPrefix]).verdict === 'verified') {
      return chosen([spanShortPrefix], names.flatMap((name, index) => isVideoFilePath(name) && index !== spanShortPrefix ? [index] : []))
    }
    const distinctOvaRun = !filenameVerified && opts.target && opts.candidate
      ? distinctTitledMultiEpOvaExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (distinctOvaRun >= 0 && proveFiles([distinctOvaRun]).verdict === 'verified') {
      return chosen([distinctOvaRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== distinctOvaRun ? [index] : []))
    }
    const multiPartSynSum = !filenameVerified && opts.target && opts.candidate
      ? multiPartInstallmentSynonymsExactSumPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiPartSynSum >= 0 && proveFiles([multiPartSynSum]).verdict === 'verified') {
      return chosen([multiPartSynSum], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiPartSynSum ? [index] : []))
    }
    const subSeqSeason = !filenameVerified && opts.target && opts.candidate
      ? subtitledSequelSeasonBatchExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (subSeqSeason >= 0 && proveFiles([subSeqSeason]).verdict === 'verified') {
      return chosen([subSeqSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== subSeqSeason ? [index] : []))
    }
    const glossedOwnRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneExactOwnRunWithGlossedFolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (glossedOwnRun >= 0 && proveFiles([glossedOwnRun]).verdict === 'verified') {
      return chosen([glossedOwnRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== glossedOwnRun ? [index] : []))
    }
    const firstS01Ova = !filenameVerified && opts.target && opts.candidate
      ? firstInstallmentYearAnchoredS01SingleOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstS01Ova >= 0 && proveFiles([firstS01Ova]).verdict === 'verified') {
      return chosen([firstS01Ova], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstS01Ova ? [index] : []))
    }
    const colonSubSingle = !filenameVerified && opts.target && opts.candidate
      ? standaloneColonSubtitleSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (colonSubSingle >= 0 && proveFiles([colonSubSingle]).verdict === 'verified') {
      return chosen([colonSubSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonSubSingle ? [index] : []))
    }
    const ovaPrefixStory = !filenameVerified && opts.target && opts.candidate
      ? standaloneMultiEpOvaWordPrefixStoryRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaPrefixStory >= 0 && proveFiles([ovaPrefixStory]).verdict === 'verified') {
      return chosen([ovaPrefixStory], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaPrefixStory ? [index] : []))
    }
    const seqPilotSp = !filenameVerified && opts.target && opts.candidate
      ? sequelTvPackSolePilotSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqPilotSp >= 0 && proveFiles([seqPilotSp]).verdict === 'verified') {
      return chosen([seqPilotSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqPilotSp ? [index] : []))
    }
    const chainOffsetOva = !filenameVerified && opts.target && opts.candidate
      ? franchiseCompleteContinuousPackChainOffsetOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chainOffsetOva >= 0 && proveFiles([chainOffsetOva]).verdict === 'verified') {
      return chosen([chainOffsetOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== chainOffsetOva ? [index] : []))
    }
    const onaBdNextYr = !filenameVerified && opts.target && opts.candidate
      ? standaloneCompiledMultiEpOnaBdNextYearSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (onaBdNextYr >= 0 && proveFiles([onaBdNextYr]).verdict === 'verified') {
      return chosen([onaBdNextYr], names.flatMap((name, index) => isVideoFilePath(name) && index !== onaBdNextYr ? [index] : []))
    }
    const uniqueSpanExtra = !filenameVerified && opts.target && opts.candidate
      ? singleVideoUniqueOwnTitleExactSpanExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (uniqueSpanExtra >= 0 && proveFiles([uniqueSpanExtra]).verdict === 'verified') {
      return chosen([uniqueSpanExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueSpanExtra ? [index] : []))
    }
    const compiledExactFull = !filenameVerified && opts.target && opts.candidate
      ? standaloneCompiledMultiEpExactFullTitleSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compiledExactFull >= 0 && proveFiles([compiledExactFull]).verdict === 'verified') {
      return chosen([compiledExactFull], names.flatMap((name, index) => isVideoFilePath(name) && index !== compiledExactFull ? [index] : []))
    }
    const ovaBesideSide = !filenameVerified && opts.target && opts.candidate
      ? distinctTitledMultiEpOvaExactRunBesideSideExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaBesideSide >= 0 && proveFiles([ovaBesideSide]).verdict === 'verified') {
      return chosen([ovaBesideSide], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaBesideSide ? [index] : []))
    }
    const parentExtrasSeq = !filenameVerified && opts.target && opts.candidate
      ? parentPackExtrasSubfolderCountPlusSequelSpecialRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentExtrasSeq >= 0 && proveFiles([parentExtrasSeq]).verdict === 'verified') {
      return chosen([parentExtrasSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExtrasSeq ? [index] : []))
    }
    const shortOvaKind = !filenameVerified && opts.target && opts.candidate
      ? shortTitleExplicitKindMultiEpOvaExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (shortOvaKind >= 0 && proveFiles([shortOvaKind]).verdict === 'verified') {
      return chosen([shortOvaKind], names.flatMap((name, index) => isVideoFilePath(name) && index !== shortOvaKind ? [index] : []))
    }
    const seriesMovSub = !filenameVerified && opts.target && opts.candidate
      ? seriesPackDedicatedMovieSubfolderExactYearSoleMovieFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seriesMovSub >= 0 && proveFiles([seriesMovSub]).verdict === 'verified') {
      return chosen([seriesMovSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seriesMovSub ? [index] : []))
    }
    const compiledUniqueExtra = !filenameVerified && opts.target && opts.candidate
      ? compiledMultiEpExtraUniqueOwnTitleSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compiledUniqueExtra >= 0 && proveFiles([compiledUniqueExtra]).verdict === 'verified') {
      return chosen([compiledUniqueExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== compiledUniqueExtra ? [index] : []))
    }
    const uniqueRunAltLetter = !filenameVerified && opts.target && opts.candidate
      ? uniqueOwnTitleRunWithAlternateLetterEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (uniqueRunAltLetter >= 0 && proveFiles([uniqueRunAltLetter]).verdict === 'verified') {
      return chosen([uniqueRunAltLetter], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueRunAltLetter ? [index] : []))
    }
    const kanjiCounterSpan = !filenameVerified && opts.target && opts.candidate
      ? kanjiCounterNativeRunInVerifiedSpanPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (kanjiCounterSpan >= 0 && proveFiles([kanjiCounterSpan]).verdict === 'verified') {
      return chosen([kanjiCounterSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== kanjiCounterSpan ? [index] : []))
    }
    const movUniqueSub = !filenameVerified && opts.target && opts.candidate
      ? singleVideoMovieUniqueSubtitleExactMatchFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movUniqueSub >= 0 && proveFiles([movUniqueSub]).verdict === 'verified') {
      return chosen([movUniqueSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== movUniqueSub ? [index] : []))
    }
    const chapArcRun = !filenameVerified && opts.target && opts.candidate
      ? chapterSubfolderUniqueArcWordExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chapArcRun >= 0 && proveFiles([chapArcRun]).verdict === 'verified') {
      return chosen([chapArcRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== chapArcRun ? [index] : []))
    }
    const transTvOva = !filenameVerified && opts.target && opts.candidate
      ? parentPackTranslatedHeadTvPlusExactOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (transTvOva >= 0 && proveFiles([transTvOva]).verdict === 'verified') {
      return chosen([transTvOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== transTvOva ? [index] : []))
    }
    const yrOvaOad = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredExactCountOvaOadMixedNumberedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrOvaOad >= 0 && proveFiles([yrOvaOad]).verdict === 'verified') {
      return chosen([yrOvaOad], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrOvaOad ? [index] : []))
    }
    const soleMovZero = !filenameVerified && opts.target && opts.candidate
      ? soleMovieZeroRivalMoviesOwnTitleExactSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleMovZero >= 0 && proveFiles([soleMovZero]).verdict === 'verified') {
      return chosen([soleMovZero], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleMovZero ? [index] : []))
    }
    const brZeroOva = !filenameVerified && opts.target && opts.candidate
      ? singleVideoBracketedZeroOvaMatchingCandidateKindFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (brZeroOva >= 0 && proveFiles([brZeroOva]).verdict === 'verified') {
      return chosen([brZeroOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== brZeroOva ? [index] : []))
    }
    const dotOrdSub = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionDottedOrdinalOwnSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dotOrdSub >= 0 && proveFiles([dotOrdSub]).verdict === 'verified') {
      return chosen([dotOrdSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== dotOrdSub ? [index] : []))
    }
    const shortGluedOva = !filenameVerified && opts.target && opts.candidate
      ? ownTitleOvaPackShortHeadGluedKindRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (shortGluedOva >= 0 && proveFiles([shortGluedOva]).verdict === 'verified') {
      return chosen([shortGluedOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== shortGluedOva ? [index] : []))
    }
    const parentSeasSpSub = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonPackParentSeasonSpecialsSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentSeasSpSub >= 0 && proveFiles([parentSeasSpSub]).verdict === 'verified') {
      return chosen([parentSeasSpSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSeasSpSub ? [index] : []))
    }
    const flatSingleSxe = !filenameVerified && opts.target && opts.candidate
      ? flatMultiSeasonOwnTitleSingleDigitSxeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (flatSingleSxe >= 0 && proveFiles([flatSingleSxe]).verdict === 'verified') {
      return chosen([flatSingleSxe], names.flatMap((name, index) => isVideoFilePath(name) && index !== flatSingleSxe ? [index] : []))
    }
    const yrInitSub = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredOwnTitleInitialismSubtitleExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrInitSub >= 0 && proveFiles([yrInitSub]).verdict === 'verified') {
      return chosen([yrInitSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrInitSub ? [index] : []))
    }
    const ongoingSp = !filenameVerified && opts.target && opts.candidate
      ? ongoingSpecialsSeriesExactSpecialNumberFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ongoingSp >= 0 && proveFiles([ongoingSp]).verdict === 'verified') {
      return chosen([ongoingSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ongoingSp ? [index] : []))
    }
    const parentNextExtra = !filenameVerified && opts.target && opts.candidate
      ? parentSeasonOnePackNextEpisodeExtraSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentNextExtra >= 0 && proveFiles([parentNextExtra]).verdict === 'verified') {
      return chosen([parentNextExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentNextExtra ? [index] : []))
    }
    const yrRangeColl = !filenameVerified && opts.target && opts.candidate
      ? franchiseYearRangeCollectionSubfolderExactPremiereYearRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrRangeColl >= 0 && proveFiles([yrRangeColl]).verdict === 'verified') {
      return chosen([yrRangeColl], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrRangeColl ? [index] : []))
    }
    const firstOvaCont = !filenameVerified && opts.target && opts.candidate
      ? firstOvaContinuousChainPlusDirectSequelPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstOvaCont >= 0 && proveFiles([firstOvaCont]).verdict === 'verified') {
      return chosen([firstOvaCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstOvaCont ? [index] : []))
    }
    const yrRangeRoot = !filenameVerified && opts.target && opts.candidate
      ? yearRangeRootFolderOwnTitleExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrRangeRoot >= 0 && proveFiles([yrRangeRoot]).verdict === 'verified') {
      return chosen([yrRangeRoot], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrRangeRoot ? [index] : []))
    }
    const ongoingTvPrefix = !filenameVerified && opts.target && opts.candidate
      ? ongoingTvExactContiguousPrefixRunExceedingShortSiblingsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ongoingTvPrefix >= 0 && proveFiles([ongoingTvPrefix]).verdict === 'verified') {
      return chosen([ongoingTvPrefix], names.flatMap((name, index) => isVideoFilePath(name) && index !== ongoingTvPrefix ? [index] : []))
    }
    const yrCandLeadEp = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredCandidateOwnTitleFolderLeadingEpNumberExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrCandLeadEp >= 0 && proveFiles([yrCandLeadEp]).verdict === 'verified') {
      return chosen([yrCandLeadEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrCandLeadEp ? [index] : []))
    }
    const collYrOwnSub = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionYearTaggedOwnTitleSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (collYrOwnSub >= 0 && proveFiles([collYrOwnSub]).verdict === 'verified') {
      return chosen([collYrOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== collYrOwnSub ? [index] : []))
    }
    const s1s2Comm = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonContinuousS1PlusS2PackWithCommentaryExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1s2Comm >= 0 && proveFiles([s1s2Comm]).verdict === 'verified') {
      return chosen([s1s2Comm], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1s2Comm ? [index] : []))
    }
    const yrMultiSpec = !filenameVerified && opts.target && opts.candidate
      ? yearTaggedMultiYearSpecialSubfolderExactYearSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (yrMultiSpec >= 0 && proveFiles([yrMultiSpec]).verdict === 'verified') {
      return chosen([yrMultiSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrMultiSpec ? [index] : []))
    }
    const altTvOvaSub = !filenameVerified && opts.target && opts.candidate
      ? alternativeTvPlusOvaSubfolderExactOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (altTvOvaSub >= 0 && proveFiles([altTvOvaSub]).verdict === 'verified') {
      return chosen([altTvOvaSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== altTvOvaSub ? [index] : []))
    }
    const fullCandOvaSyn = !filenameVerified && opts.target && opts.candidate
      ? fullTitleCandidateOwnOvaSynonymExactCountRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (fullCandOvaSyn >= 0 && proveFiles([fullCandOvaSyn]).verdict === 'verified') {
      return chosen([fullCandOvaSyn], names.flatMap((name, index) => isVideoFilePath(name) && index !== fullCandOvaSyn ? [index] : []))
    }
    const shortTvYr = !filenameVerified && opts.target && opts.candidate
      ? shortTitleTvSeriesYearAnchoredExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (shortTvYr >= 0 && proveFiles([shortTvYr]).verdict === 'verified') {
      return chosen([shortTvYr], names.flatMap((name, index) => isVideoFilePath(name) && index !== shortTvYr ? [index] : []))
    }
    const soleParOnaSpec = !filenameVerified && opts.target && opts.candidate
      ? soleParentShortOnaInParentTvSpecialsSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleParOnaSpec >= 0 && proveFiles([soleParOnaSpec]).verdict === 'verified') {
      return chosen([soleParOnaSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleParOnaSpec ? [index] : []))
    }
    const shortTwoSeason = !filenameVerified && opts.target && opts.candidate
      ? shortTitleTwoSeasonCompleteSeriesPrequelPlusSequelRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (shortTwoSeason >= 0 && proveFiles([shortTwoSeason]).verdict === 'verified') {
      return chosen([shortTwoSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== shortTwoSeason ? [index] : []))
    }
    const bridgePartOva = !filenameVerified && opts.target && opts.candidate
      ? bridgeExtraOvaPartNumberedExactCountRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bridgePartOva >= 0 && proveFiles([bridgePartOva]).verdict === 'verified') {
      return chosen([bridgePartOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== bridgePartOva ? [index] : []))
    }
    const bridgeOvaPack = !filenameVerified && opts.target && opts.candidate
      ? bridgeOvaCountedOnAfterPrequelOrLabeledOvaInFranchisePackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bridgeOvaPack >= 0 && proveFiles([bridgeOvaPack]).verdict === 'verified') {
      return chosen([bridgeOvaPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== bridgeOvaPack ? [index] : []))
    }
    const firstOvaBare = !filenameVerified && opts.target && opts.candidate
      ? firstWorkOvaExactCountBareTitlePackExceedsOrDiffersFromSequelTvFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstOvaBare >= 0 && proveFiles([firstOvaBare]).verdict === 'verified') {
      return chosen([firstOvaBare], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstOvaBare ? [index] : []))
    }
    const earliestS01 = !filenameVerified && opts.target && opts.candidate
      ? earliestAiredUnsuffixedSerialS01ExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (earliestS01 >= 0 && proveFiles([earliestS01]).verdict === 'verified') {
      return chosen([earliestS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== earliestS01 ? [index] : []))
    }
    const compOnaParent = !filenameVerified && opts.target && opts.candidate
      ? compiledMultiEpOnaParentPrefixedUniqueOwnTitleSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compOnaParent >= 0 && proveFiles([compOnaParent]).verdict === 'verified') {
      return chosen([compOnaParent], names.flatMap((name, index) => isVideoFilePath(name) && index !== compOnaParent ? [index] : []))
    }
    const collRangeBlk = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionExactOwnTitleSubfolderEpisodeRangeBlockFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (collRangeBlk >= 0 && proveFiles([collRangeBlk]).verdict === 'verified') {
      return chosen([collRangeBlk], names.flatMap((name, index) => isVideoFilePath(name) && index !== collRangeBlk ? [index] : []))
    }
    const sonoNative = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeSonoNumberedEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (sonoNative >= 0 && proveFiles([sonoNative]).verdict === 'verified') {
      return chosen([sonoNative], names.flatMap((name, index) => isVideoFilePath(name) && index !== sonoNative ? [index] : []))
    }
    const collYrSole = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionExactYearOwnTitleSubfolderSoleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (collYrSole >= 0 && proveFiles([collYrSole]).verdict === 'verified') {
      return chosen([collYrSole], names.flatMap((name, index) => isVideoFilePath(name) && index !== collYrSole ? [index] : []))
    }
    const shortYrOva = !filenameVerified && opts.target && opts.candidate
      ? shortTitleYearAnchoredCompiledTwoEpOvaSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (shortYrOva >= 0 && proveFiles([shortYrOva]).verdict === 'verified') {
      return chosen([shortYrOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== shortYrOva ? [index] : []))
    }
    const mirrorMkv = !filenameVerified && opts.target && opts.candidate
      ? mirroredContainerSubfolderCleanMkvExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (mirrorMkv >= 0 && proveFiles([mirrorMkv]).verdict === 'verified') {
      return chosen([mirrorMkv], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirrorMkv ? [index] : []))
    }
    const specPtPair = !filenameVerified && opts.target && opts.candidate
      ? listedUniqueSubtitleFranchiseSpecialsPtPairFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (specPtPair >= 0 && proveFiles([specPtPair]).verdict === 'verified') {
      return chosen([specPtPair], names.flatMap((name, index) => isVideoFilePath(name) && index !== specPtPair ? [index] : []))
    }
    const qualKindOva = !filenameVerified && opts.target && opts.candidate
      ? franchisePackExactOwnTitlePlusKindExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (qualKindOva >= 0 && proveFiles([qualKindOva]).verdict === 'verified') {
      return chosen([qualKindOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== qualKindOva ? [index] : []))
    }
    const bilingualSlash = !filenameVerified && opts.target && opts.candidate
      ? bilingualSlashBracketCandidateFirstNativeAliasExactBracketedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bilingualSlash >= 0 && proveFiles([bilingualSlash]).verdict === 'verified') {
      return chosen([bilingualSlash], names.flatMap((name, index) => isVideoFilePath(name) && index !== bilingualSlash ? [index] : []))
    }
    const ovaSingPlur = !filenameVerified && opts.target && opts.candidate
      ? soleFranchiseOvaSingularVsPluralOwnTitleExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaSingPlur >= 0 && proveFiles([ovaSingPlur]).verdict === 'verified') {
      return chosen([ovaSingPlur], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaSingPlur ? [index] : []))
    }
    const colonCaseRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneColonHeadExactCaseOrEpisodeWordRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (colonCaseRun >= 0 && proveFiles([colonCaseRun]).verdict === 'verified') {
      return chosen([colonCaseRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonCaseRun ? [index] : []))
    }
    const sharedMovSub = !filenameVerified && opts.target && opts.candidate
      ? sharedMovieSubseriesPackExactOwnTrailingSubtitleFile(names, opts.target, opts.candidate?.title) : -1
    if (sharedMovSub >= 0 && proveFiles([sharedMovSub]).verdict === 'verified') {
      return chosen([sharedMovSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== sharedMovSub ? [index] : []))
    }
    const parentExRun = !filenameVerified && opts.target && opts.candidate
      ? soleParentSpecialInlineExHyphenNumberExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentExRun >= 0 && proveFiles([parentExRun]).verdict === 'verified') {
      return chosen([parentExRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExRun ? [index] : []))
    }
    const nativeYearVol = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionExactYearNativeOwnTitleVolRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeYearVol >= 0 && proveFiles([nativeYearVol]).verdict === 'verified') {
      return chosen([nativeYearVol], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeYearVol ? [index] : []))
    }
    const ovaRecapRun = !filenameVerified && opts.target && opts.candidate
      ? soleParentOvaPackExactRunBesideUnnumberedRecapFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaRecapRun >= 0 && proveFiles([ovaRecapRun]).verdict === 'verified') {
      return chosen([ovaRecapRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaRecapRun ? [index] : []))
    }
    const tvRootCountedSp = !filenameVerified && opts.target && opts.candidate
      ? parentTvRootCountedOnSpecialsBesideExtraSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (tvRootCountedSp >= 0 && proveFiles([tvRootCountedSp]).verdict === 'verified') {
      return chosen([tvRootCountedSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== tvRootCountedSp ? [index] : []))
    }
    const bilingualSlashRun = !filenameVerified && opts.target && opts.candidate
      ? bilingualSlashCandidateUniqueOwnTitleExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bilingualSlashRun >= 0 && proveFiles([bilingualSlashRun]).verdict === 'verified') {
      return chosen([bilingualSlashRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== bilingualSlashRun ? [index] : []))
    }
    const extrasSubOwnTitle = !filenameVerified && opts.target && opts.candidate
      ? franchisePackExtrasSubfolderExactUniqueOwnTitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (extrasSubOwnTitle >= 0 && proveFiles([extrasSubOwnTitle]).verdict === 'verified') {
      return chosen([extrasSubOwnTitle], names.flatMap((name, index) => isVideoFilePath(name) && index !== extrasSubOwnTitle ? [index] : []))
    }
    const s00FirstPd = !filenameVerified && opts.target && opts.candidate
      ? franchisePackS00SubfolderFirstSeasonPictureDramaExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s00FirstPd >= 0 && proveFiles([s00FirstPd]).verdict === 'verified') {
      return chosen([s00FirstPd], names.flatMap((name, index) => isVideoFilePath(name) && index !== s00FirstPd ? [index] : []))
    }
    const bareSpecialRun = !filenameVerified && opts.target && opts.candidate
      ? multiEpSpecialBareExactOwnTitleRunDisambiguatedByCountFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bareSpecialRun >= 0 && proveFiles([bareSpecialRun]).verdict === 'verified') {
      return chosen([bareSpecialRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== bareSpecialRun ? [index] : []))
    }
    const ovaSpanPlusSp = !filenameVerified && opts.target && opts.candidate
      ? uniqueOwnTitleOvaSpanPlusBonusSpecialPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaSpanPlusSp >= 0 && proveFiles([ovaSpanPlusSp]).verdict === 'verified') {
      return chosen([ovaSpanPlusSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaSpanPlusSp ? [index] : []))
    }
    const ownSubCodeX = !filenameVerified && opts.target && opts.candidate
      ? franchisePackExactOwnTitleSubfolderCodeXEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSubCodeX >= 0 && proveFiles([ownSubCodeX]).verdict === 'verified') {
      return chosen([ownSubCodeX], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSubCodeX ? [index] : []))
    }
    const plusBundleSub = !filenameVerified && opts.target && opts.candidate
      ? compoundPlusBundleExactOwnSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (plusBundleSub >= 0 && proveFiles([plusBundleSub]).verdict === 'verified') {
      return chosen([plusBundleSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== plusBundleSub ? [index] : []))
    }
    const parentSeasonSp = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonFranchisePackParentSpecialsSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentSeasonSp >= 0 && proveFiles([parentSeasonSp]).verdict === 'verified') {
      return chosen([parentSeasonSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSeasonSp ? [index] : []))
    }
    const numberedOvaInst = !filenameVerified && opts.target && opts.candidate
      ? franchisePackNumberedOvaInstallmentFile(names, opts.target, opts.candidate?.title) : -1
    if (numberedOvaInst >= 0 && proveFiles([numberedOvaInst]).verdict === 'verified') {
      return chosen([numberedOvaInst], names.flatMap((name, index) => isVideoFilePath(name) && index !== numberedOvaInst ? [index] : []))
    }
    const s00ProperNoun = !filenameVerified && opts.target && opts.candidate
      ? franchisePackSpecialsS00UniqueProperNounTrailingWordFile(names, opts.target, opts.candidate?.title) : -1
    if (s00ProperNoun >= 0 && proveFiles([s00ProperNoun]).verdict === 'verified') {
      return chosen([s00ProperNoun], names.flatMap((name, index) => isVideoFilePath(name) && index !== s00ProperNoun ? [index] : []))
    }
    const prequelOvaArtSub = !filenameVerified && opts.target && opts.candidate
      ? prequelTvPackSoleOvaArticleNormalizedSubtitleFile(names, opts.target, opts.candidate?.title) : -1
    if (prequelOvaArtSub >= 0 && proveFiles([prequelOvaArtSub]).verdict === 'verified') {
      return chosen([prequelOvaArtSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== prequelOvaArtSub ? [index] : []))
    }
    const altTvPilot = !filenameVerified && opts.target && opts.candidate
      ? alternativeTvPlusPilotPackSolePilotS00File(names, opts.target, opts.candidate?.title) : -1
    if (altTvPilot >= 0 && proveFiles([altTvPilot]).verdict === 'verified') {
      return chosen([altTvPilot], names.flatMap((name, index) => isVideoFilePath(name) && index !== altTvPilot ? [index] : []))
    }
    const exactOwnOva = !filenameVerified && opts.target && opts.candidate
      ? franchisePackExactUniqueOwnTitleOvaSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (exactOwnOva >= 0 && proveFiles([exactOwnOva]).verdict === 'verified') {
      return chosen([exactOwnOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== exactOwnOva ? [index] : []))
    }
    const yrMoviesArt = !filenameVerified && opts.target && opts.candidate
      ? franchisePackYearTaggedMoviesSubfolderArticleNormalizedMovieFile(names, opts.target, opts.candidate?.title) : -1
    if (yrMoviesArt >= 0 && proveFiles([yrMoviesArt]).verdict === 'verified') {
      return chosen([yrMoviesArt], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrMoviesArt ? [index] : []))
    }
    const transParentOva = !filenameVerified && opts.target && opts.candidate
      ? franchisePackOvasSubfolderTranslatedParentHeadSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (transParentOva >= 0 && proveFiles([transParentOva]).verdict === 'verified') {
      return chosen([transParentOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== transParentOva ? [index] : []))
    }
    const nativeExSp = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackNativeExEpisodeLoneSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (nativeExSp >= 0 && proveFiles([nativeExSp]).verdict === 'verified') {
      return chosen([nativeExSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeExSp ? [index] : []))
    }
    const uniqueColMov = !filenameVerified && opts.target && opts.candidate
      ? soleMovieUniqueColonHeadSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (uniqueColMov >= 0 && proveFiles([uniqueColMov]).verdict === 'verified') {
      return chosen([uniqueColMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueColMov ? [index] : []))
    }
    const charCornerSp = !filenameVerified && opts.target && opts.candidate
      ? franchisePackCharacterCornerCountryDemonymSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (charCornerSp >= 0 && proveFiles([charCornerSp]).verdict === 'verified') {
      return chosen([charCornerSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== charCornerSp ? [index] : []))
    }
    const ownSubDirRun = !filenameVerified && opts.target && opts.candidate
      ? franchisePackOwnSubtitleSubfolderExactEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSubDirRun >= 0 && proveFiles([ownSubDirRun]).verdict === 'verified') {
      return chosen([ownSubDirRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSubDirRun ? [index] : []))
    }
    const brackS01Run = !filenameVerified && opts.target && opts.candidate
      ? bracketedOwnTitleGlossedExactYearS01RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (brackS01Run >= 0 && proveFiles([brackS01Run]).verdict === 'verified') {
      return chosen([brackS01Run], names.flatMap((name, index) => isVideoFilePath(name) && index !== brackS01Run ? [index] : []))
    }
    const interS00Run = !filenameVerified && opts.target && opts.candidate
      ? parentPackInterleavedS00ExactOwnTitleSortedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (interS00Run >= 0 && proveFiles([interS00Run]).verdict === 'verified') {
      return chosen([interS00Run], names.flatMap((name, index) => isVideoFilePath(name) && index !== interS00Run ? [index] : []))
    }
    const s1BareEpRun = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonFirstSeasonSubfolderBareEpDotRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1BareEpRun >= 0 && proveFiles([s1BareEpRun]).verdict === 'verified') {
      return chosen([s1BareEpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1BareEpRun ? [index] : []))
    }
    const soleSerNatRun = !filenameVerified && opts.target && opts.candidate
      ? soleSeriesVsSingleEpMovieAliasOwnerNativeEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleSerNatRun >= 0 && proveFiles([soleSerNatRun]).verdict === 'verified') {
      return chosen([soleSerNatRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleSerNatRun ? [index] : []))
    }
    const oddHashNatRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeExactTitleOddInterleavedHashRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (oddHashNatRun >= 0 && proveFiles([oddHashNatRun]).verdict === 'verified') {
      return chosen([oddHashNatRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== oddHashNatRun ? [index] : []))
    }
    const proMidEpiSp = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackPrologueMidAndEpilogueThreeSpecialsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (proMidEpiSp >= 0 && proveFiles([proMidEpiSp]).verdict === 'verified') {
      return chosen([proMidEpiSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== proMidEpiSp ? [index] : []))
    }
    const quotedHashNat = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeQuotedHashRunIgnoringKatakanaTrailerFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (quotedHashNat >= 0 && proveFiles([quotedHashNat]).verdict === 'verified') {
      return chosen([quotedHashNat], names.flatMap((name, index) => isVideoFilePath(name) && index !== quotedHashNat ? [index] : []))
    }
    const gluedFinalRun = !filenameVerified && opts.target && opts.candidate
      ? gluedFinalOrEndSuffixExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (gluedFinalRun >= 0 && proveFiles([gluedFinalRun]).verdict === 'verified') {
      return chosen([gluedFinalRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== gluedFinalRun ? [index] : []))
    }
    const preOvaCont = !filenameVerified && opts.target && opts.candidate
      ? prequelOvaContinuousExactSumPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preOvaCont >= 0 && proveFiles([preOvaCont]).verdict === 'verified') {
      return chosen([preOvaCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== preOvaCont ? [index] : []))
    }
    const anthAbSplit = !filenameVerified && opts.target && opts.candidate
      ? anthologyExactCountSingleAbSplitPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (anthAbSplit >= 0 && proveFiles([anthAbSplit]).verdict === 'verified') {
      return chosen([anthAbSplit], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthAbSplit ? [index] : []))
    }
    const hashBesideSpEd = !filenameVerified && opts.target && opts.candidate
      ? standaloneOwnTitleExactHashRunBesideSpecialsAndEdFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (hashBesideSpEd >= 0 && proveFiles([hashBesideSpEd]).verdict === 'verified') {
      return chosen([hashBesideSpEd], names.flatMap((name, index) => isVideoFilePath(name) && index !== hashBesideSpEd ? [index] : []))
    }
    const s1CombSeq = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonCombinedDirectSequelSameYearS01ExactSumRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1CombSeq >= 0 && proveFiles([s1CombSeq]).verdict === 'verified') {
      return chosen([s1CombSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1CombSeq ? [index] : []))
    }
    const rootS01Recap = !filenameVerified && opts.target && opts.candidate
      ? standaloneRootS01ExactRunAllowingSpRecapLabelFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (rootS01Recap >= 0 && proveFiles([rootS01Recap]).verdict === 'verified') {
      return chosen([rootS01Recap], names.flatMap((name, index) => isVideoFilePath(name) && index !== rootS01Recap ? [index] : []))
    }
    const pvTitledRun = !filenameVerified && opts.target && opts.candidate
      ? standalonePvTitledExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pvTitledRun >= 0 && proveFiles([pvTitledRun]).verdict === 'verified') {
      return chosen([pvTitledRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== pvTitledRun ? [index] : []))
    }
    const gluedNatHalf = !filenameVerified && opts.target && opts.candidate
      ? bilingualExactSpanGluedNativeRunBesideHalfEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (gluedNatHalf >= 0 && proveFiles([gluedNatHalf]).verdict === 'verified') {
      return chosen([gluedNatHalf], names.flatMap((name, index) => isVideoFilePath(name) && index !== gluedNatHalf ? [index] : []))
    }
    const parentS00Run = !filenameVerified && opts.target && opts.candidate
      ? parentSeriesPackS00ExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentS00Run >= 0 && proveFiles([parentS00Run]).verdict === 'verified') {
      return chosen([parentS00Run], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentS00Run ? [index] : []))
    }
    const preqSingleCont = !filenameVerified && opts.target && opts.candidate
      ? directPrequelSingleFileContinuousEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqSingleCont >= 0 && proveFiles([preqSingleCont]).verdict === 'verified') {
      return chosen([preqSingleCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSingleCont ? [index] : []))
    }
    const seasonRangePart = !filenameVerified && opts.target && opts.candidate
      ? seasonSubfolderExactContiguousRangePartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seasonRangePart >= 0 && proveFiles([seasonRangePart]).verdict === 'verified') {
      return chosen([seasonRangePart], names.flatMap((name, index) => isVideoFilePath(name) && index !== seasonRangePart ? [index] : []))
    }
    const ownRootS01Run = !filenameVerified && opts.target && opts.candidate
      ? ownTitleRootS01ExactEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownRootS01Run >= 0 && proveFiles([ownRootS01Run]).verdict === 'verified') {
      return chosen([ownRootS01Run], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownRootS01Run ? [index] : []))
    }
    const parentOnaCount = !filenameVerified && opts.target && opts.candidate
      ? parentOnaPackCountedOnRootRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentOnaCount >= 0 && proveFiles([parentOnaCount]).verdict === 'verified') {
      return chosen([parentOnaCount], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentOnaCount ? [index] : []))
    }
    const exactSpanBare = !filenameVerified && opts.target && opts.candidate
      ? exactSpanCandidateBareEpisodeTitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (exactSpanBare >= 0 && proveFiles([exactSpanBare]).verdict === 'verified') {
      return chosen([exactSpanBare], names.flatMap((name, index) => isVideoFilePath(name) && index !== exactSpanBare ? [index] : []))
    }
    const sharedPrefPart = !filenameVerified && opts.target && opts.candidate
      ? standaloneVerifiedCandidateSharedPrefixExactPartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (sharedPrefPart >= 0 && proveFiles([sharedPrefPart]).verdict === 'verified') {
      return chosen([sharedPrefPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== sharedPrefPart ? [index] : []))
    }
    const yrParenKind = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredParenthesizedKindExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrParenKind >= 0 && proveFiles([yrParenKind]).verdict === 'verified') {
      return chosen([yrParenKind], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrParenKind ? [index] : []))
    }
    const uniqSpanSxe = !filenameVerified && opts.target && opts.candidate
      ? uniqueOwnTitleDeclaredSpanUniformSxeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (uniqSpanSxe >= 0 && proveFiles([uniqSpanSxe]).verdict === 'verified') {
      return chosen([uniqSpanSxe], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqSpanSxe ? [index] : []))
    }
    const kwSubOvaSp = !filenameVerified && opts.target && opts.candidate
      ? franchisePackOwnKeywordSubfolderParentOvasPlusSp1AndSoleRemainingSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (kwSubOvaSp >= 0 && proveFiles([kwSubOvaSp]).verdict === 'verified') {
      return chosen([kwSubOvaSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== kwSubOvaSp ? [index] : []))
    }
    const arcParenEp = !filenameVerified && opts.target && opts.candidate
      ? ownArcBatchParenthesizedEpContiguousRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (arcParenEp >= 0 && proveFiles([arcParenEp]).verdict === 'verified') {
      return chosen([arcParenEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== arcParenEp ? [index] : []))
    }
    const spaceHalfSp = !filenameVerified && opts.target && opts.candidate
      ? soleMainSeriesOwnTitleSpaceNumberedExactRunBesideHalfEpAndSpecialsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spaceHalfSp >= 0 && proveFiles([spaceHalfSp]).verdict === 'verified') {
      return chosen([spaceHalfSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== spaceHalfSp ? [index] : []))
    }
    const s1PlusSoleS00 = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackSeason1PlusSoleS00CompiledOvaFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1PlusSoleS00 >= 0 && proveFiles([s1PlusSoleS00]).verdict === 'verified') {
      return chosen([s1PlusSoleS00], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1PlusSoleS00 ? [index] : []))
    }
    const preqContS01 = !filenameVerified && opts.target && opts.candidate
      ? directPrequelOwnSubtitleContinuousS01RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqContS01 >= 0 && proveFiles([preqContS01]).verdict === 'verified') {
      return chosen([preqContS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqContS01 ? [index] : []))
    }
    const colonHeadEnd = !filenameVerified && opts.target && opts.candidate
      ? uniqueColonHeadExactEpisodeRunIgnoringEndThemesFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (colonHeadEnd >= 0 && proveFiles([colonHeadEnd]).verdict === 'verified') {
      return chosen([colonHeadEnd], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonHeadEnd ? [index] : []))
    }
    const ownSeasonCont = !filenameVerified && opts.target && opts.candidate
      ? franchiseOwnTitleSeasonSubfolderContinuousExactCountRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSeasonCont >= 0 && proveFiles([ownSeasonCont]).verdict === 'verified') {
      return chosen([ownSeasonCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSeasonCont ? [index] : []))
    }
    const prologS01End = !filenameVerified && opts.target && opts.candidate
      ? standalonePrologueZeroPlusMainS01EndRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (prologS01End >= 0 && proveFiles([prologS01End]).verdict === 'verified') {
      return chosen([prologS01End], names.flatMap((name, index) => isVideoFilePath(name) && index !== prologS01End ? [index] : []))
    }
    const s1ArtNorm = !filenameVerified && opts.target && opts.candidate
      ? verifiedSeasonOneCandidateArticleNormalizedRootExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1ArtNorm >= 0 && proveFiles([s1ArtNorm]).verdict === 'verified') {
      return chosen([s1ArtNorm], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1ArtNorm ? [index] : []))
    }
    const yearMinorSpell = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredFolderMinorSpellingExactRunBesideHalfEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yearMinorSpell >= 0 && proveFiles([yearMinorSpell]).verdict === 'verified') {
      return chosen([yearMinorSpell], names.flatMap((name, index) => isVideoFilePath(name) && index !== yearMinorSpell ? [index] : []))
    }
    const zeroIdxHalf = !filenameVerified && opts.target && opts.candidate
      ? standaloneZeroIndexedExactRunBesideHalfEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (zeroIdxHalf >= 0 && proveFiles([zeroIdxHalf]).verdict === 'verified') {
      return chosen([zeroIdxHalf], names.flatMap((name, index) => isVideoFilePath(name) && index !== zeroIdxHalf ? [index] : []))
    }
    const onaOvaPart = !filenameVerified && opts.target && opts.candidate
      ? onaUniqueProperNounSubtitleOvaTaggedPartRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (onaOvaPart >= 0 && proveFiles([onaOvaPart]).verdict === 'verified') {
      return chosen([onaOvaPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== onaOvaPart ? [index] : []))
    }
    const ownLongUnderSpec = !filenameVerified && opts.target && opts.candidate
      ? uniqueOwnTitleUnderscoreSpaceNumberedExactRunBesideUnnumberedSpecialsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownLongUnderSpec >= 0 && proveFiles([ownLongUnderSpec]).verdict === 'verified') {
      return chosen([ownLongUnderSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownLongUnderSpec ? [index] : []))
    }
    const parentExSpan = !filenameVerified && opts.target && opts.candidate
      ? parentExactExSpanRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentExSpan >= 0 && proveFiles([parentExSpan]).verdict === 'verified') {
      return chosen([parentExSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExSpan ? [index] : []))
    }
    const threeSeasonCont = !filenameVerified && opts.target && opts.candidate
      ? threeSeasonPrequelTargetSequelExactSumContinuousPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (threeSeasonCont >= 0 && proveFiles([threeSeasonCont]).verdict === 'verified') {
      return chosen([threeSeasonCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== threeSeasonCont ? [index] : []))
    }
    const s1s2ChainRoot = !filenameVerified && opts.target && opts.candidate
      ? seasonOneAndTwoCombinedPackChainOffsetDirectRootRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1s2ChainRoot >= 0 && proveFiles([s1s2ChainRoot]).verdict === 'verified') {
      return chosen([s1s2ChainRoot], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1s2ChainRoot ? [index] : []))
    }
    const ownRangeSeqOva = !filenameVerified && opts.target && opts.candidate
      ? ownTitleRangePartitionPlusDirectSequelOvaExactSumFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownRangeSeqOva >= 0 && proveFiles([ownRangeSeqOva]).verdict === 'verified') {
      return chosen([ownRangeSeqOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownRangeSeqOva ? [index] : []))
    }
    const dashSeasonExtra = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonDashSubfolderExactEpisodeRunAllowingParenExtraTagFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dashSeasonExtra >= 0 && proveFiles([dashSeasonExtra]).verdict === 'verified') {
      return chosen([dashSeasonExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== dashSeasonExtra ? [index] : []))
    }
    const commaSynSingle = !filenameVerified && opts.target && opts.candidate
      ? commaListedMultiPartOwnSynonymSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (commaSynSingle >= 0 && proveFiles([commaSynSingle]).verdict === 'verified') {
      return chosen([commaSynSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== commaSynSingle ? [index] : []))
    }
    const s1SpecSub = !filenameVerified && opts.target && opts.candidate
      ? parentSeasonOneSpecialsNumberedSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1SpecSub >= 0 && proveFiles([s1SpecSub]).verdict === 'verified') {
      return chosen([s1SpecSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1SpecSub ? [index] : []))
    }
    const s1OwnSub = !filenameVerified && opts.target && opts.candidate
      ? parentSeasonOneSubfolderOwnSubtitleExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1OwnSub >= 0 && proveFiles([s1OwnSub]).verdict === 'verified') {
      return chosen([s1OwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1OwnSub ? [index] : []))
    }
    const spanKanjiRun = !filenameVerified && opts.target && opts.candidate
      ? verifiedSpanPackKanjiCounterExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spanKanjiRun >= 0 && proveFiles([spanKanjiRun]).verdict === 'verified') {
      return chosen([spanKanjiRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== spanKanjiRun ? [index] : []))
    }
    const soleMultiSpRun = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackSoleMultiEpSpecialUniformRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleMultiSpRun >= 0 && proveFiles([soleMultiSpRun]).verdict === 'verified') {
      return chosen([soleMultiSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleMultiSpRun ? [index] : []))
    }
    const shortSubExact = !filenameVerified && opts.target && opts.candidate
      ? verifiedShortSubTitleExactSpaceNumberedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (shortSubExact >= 0 && proveFiles([shortSubExact]).verdict === 'verified') {
      return chosen([shortSubExact], names.flatMap((name, index) => isVideoFilePath(name) && index !== shortSubExact ? [index] : []))
    }
    const colonChainSum = !filenameVerified && opts.target && opts.candidate
      ? colonHeadChainExactSumBatchPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (colonChainSum >= 0 && proveFiles([colonChainSum]).verdict === 'verified') {
      return chosen([colonChainSum], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonChainSum ? [index] : []))
    }
    const zeroIdxRun = !filenameVerified && opts.target && opts.candidate
      ? verifiedZeroIndexedExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (zeroIdxRun >= 0 && proveFiles([zeroIdxRun]).verdict === 'verified') {
      return chosen([zeroIdxRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== zeroIdxRun ? [index] : []))
    }
    const ovaExpSub = !filenameVerified && opts.target && opts.candidate
      ? ovaExpandedOrSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaExpSub >= 0 && proveFiles([ovaExpSub]).verdict === 'verified') {
      return chosen([ovaExpSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaExpSub ? [index] : []))
    }
    const pairedAndEp = !filenameVerified && opts.target && opts.candidate
      ? verifiedCandidatePairedAndEpisodeFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pairedAndEp >= 0 && proveFiles([pairedAndEp]).verdict === 'verified') {
      return chosen([pairedAndEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== pairedAndEp ? [index] : []))
    }
    const parentTvSumSp = !filenameVerified && opts.target && opts.candidate
      ? parentTvPlusExactSumSpecialsContinuousPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentTvSumSp >= 0 && proveFiles([parentTvSumSp]).verdict === 'verified') {
      return chosen([parentTvSumSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentTvSumSp ? [index] : []))
    }
    const parentZeroSp = !filenameVerified && opts.target && opts.candidate
      ? parentPackSpecialsSubfolderZeroIndexedSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentZeroSp >= 0 && proveFiles([parentZeroSp]).verdict === 'verified') {
      return chosen([parentZeroSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentZeroSp ? [index] : []))
    }
    const multiChainSum = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonChainExactSumContinuousPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiChainSum >= 0 && proveFiles([multiChainSum]).verdict === 'verified') {
      return chosen([multiChainSum], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiChainSum ? [index] : []))
    }
    const uniqueSubBridge = !filenameVerified && opts.target && opts.candidate
      ? uniqueColonSubtitleExactRunResolvingBridgeSeasonTagFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (uniqueSubBridge >= 0 && proveFiles([uniqueSubBridge]).verdict === 'verified') {
      return chosen([uniqueSubBridge], names.flatMap((name, index) => isVideoFilePath(name) && index !== uniqueSubBridge ? [index] : []))
    }
    const firstInstGlued = !filenameVerified && opts.target && opts.candidate
      ? firstInstallmentNumberedOneSubfolderGluedDigitExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstInstGlued >= 0 && proveFiles([firstInstGlued]).verdict === 'verified') {
      return chosen([firstInstGlued], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstInstGlued ? [index] : []))
    }
    const soleHalfFinale = !filenameVerified && opts.target && opts.candidate
      ? standaloneExactCountPlusSoleHalfEpFinaleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleHalfFinale >= 0 && proveFiles([soleHalfFinale]).verdict === 'verified') {
      return chosen([soleHalfFinale], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleHalfFinale ? [index] : []))
    }
    const chainOffSub = !filenameVerified && opts.target && opts.candidate
      ? franchisePackChainOffsetOwnSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (chainOffSub >= 0 && proveFiles([chainOffSub]).verdict === 'verified') {
      return chosen([chainOffSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== chainOffSub ? [index] : []))
    }
    const firstSeasonContSpan = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonContinuousMultiSeasonSpanBatchPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstSeasonContSpan >= 0 && proveFiles([firstSeasonContSpan]).verdict === 'verified') {
      return chosen([firstSeasonContSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstSeasonContSpan ? [index] : []))
    }
    const seqGluedChain = !filenameVerified && opts.target && opts.candidate
      ? sequelSeasonNumberedSubfolderGluedDigitChainRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqGluedChain >= 0 && proveFiles([seqGluedChain]).verdict === 'verified') {
      return chosen([seqGluedChain], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqGluedChain ? [index] : []))
    }
    const s1KanjiSub = !filenameVerified && opts.target && opts.candidate
      ? seasonOneSubfolderKanjiEpisodeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1KanjiSub >= 0 && proveFiles([s1KanjiSub]).verdict === 'verified') {
      return chosen([s1KanjiSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1KanjiSub ? [index] : []))
    }
    const yrSpanCompSp = !filenameVerified && opts.target && opts.candidate
      ? singleVideoCompiledExactSpanYearAnchoredSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrSpanCompSp >= 0 && proveFiles([yrSpanCompSp]).verdict === 'verified') {
      return chosen([yrSpanCompSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrSpanCompSp ? [index] : []))
    }
    const ovaSoleFeat = !filenameVerified && opts.target && opts.candidate
      ? standaloneCompiledMultiEpOvaSoleFeatureBesideBonusAndTrailerFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaSoleFeat >= 0 && proveFiles([ovaSoleFeat]).verdict === 'verified') {
      return chosen([ovaSoleFeat], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaSoleFeat ? [index] : []))
    }
    const seqBatchOff = !filenameVerified && opts.target && opts.candidate
      ? verifiedSequelBatchExactOffsetContiguousRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqBatchOff >= 0 && proveFiles([seqBatchOff]).verdict === 'verified') {
      return chosen([seqBatchOff], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqBatchOff ? [index] : []))
    }
    const repPdSlice = !filenameVerified && opts.target && opts.candidate
      ? franchisePackRepeatedPictureDramaSeasonSliceFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (repPdSlice >= 0 && proveFiles([repPdSlice]).verdict === 'verified') {
      return chosen([repPdSlice], names.flatMap((name, index) => isVideoFilePath(name) && index !== repPdSlice ? [index] : []))
    }
    const spanBareSp = !filenameVerified && opts.target && opts.candidate
      ? verifiedSpanDedicatedSpecialsBareSpEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spanBareSp >= 0 && proveFiles([spanBareSp]).verdict === 'verified') {
      return chosen([spanBareSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== spanBareSp ? [index] : []))
    }
    const microWeekly = !filenameVerified && opts.target && opts.candidate
      ? standaloneMicroShortCompiledWeeklyEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (microWeekly >= 0 && proveFiles([microWeekly]).verdict === 'verified') {
      return chosen([microWeekly], names.flatMap((name, index) => isVideoFilePath(name) && index !== microWeekly ? [index] : []))
    }
    const twoEpOvaComp = !filenameVerified && opts.target && opts.candidate
      ? standaloneTwoEpOvaExactOwnTitleCompiledSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (twoEpOvaComp >= 0 && proveFiles([twoEpOvaComp]).verdict === 'verified') {
      return chosen([twoEpOvaComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== twoEpOvaComp ? [index] : []))
    }
    const seqOvaUnc = !filenameVerified && opts.target && opts.candidate
      ? sequelOvaChainRomanTwoMirroredCensoredEditionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqOvaUnc >= 0 && proveFiles([seqOvaUnc]).verdict === 'verified') {
      return chosen([seqOvaUnc], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqOvaUnc ? [index] : []))
    }
    const numIdSlug = !filenameVerified && opts.target && opts.candidate
      ? verifiedCandidateNumericIdPrefixedEpisodeSlugExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (numIdSlug >= 0 && proveFiles([numIdSlug]).verdict === 'verified') {
      return chosen([numIdSlug], names.flatMap((name, index) => isVideoFilePath(name) && index !== numIdSlug ? [index] : []))
    }
    const setsuMaki = !filenameVerified && opts.target && opts.candidate
      ? trilogySetsugetsukaMakiSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (setsuMaki >= 0 && proveFiles([setsuMaki]).verdict === 'verified') {
      return chosen([setsuMaki], names.flatMap((name, index) => isVideoFilePath(name) && index !== setsuMaki ? [index] : []))
    }
    const mixedParenPart = !filenameVerified && opts.target && opts.candidate
      ? verifiedCandidateMixedSingleAndPairedParenEpisodePartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (mixedParenPart >= 0 && proveFiles([mixedParenPart]).verdict === 'verified') {
      return chosen([mixedParenPart], names.flatMap((name, index) => isVideoFilePath(name) && index !== mixedParenPart ? [index] : []))
    }
    const bracketRunExtra = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeOrTitleBracketedExactRunBesideExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bracketRunExtra >= 0 && proveFiles([bracketRunExtra]).verdict === 'verified') {
      return chosen([bracketRunExtra], names.flatMap((name, index) => isVideoFilePath(name) && index !== bracketRunExtra ? [index] : []))
    }
    const nativeKanjiCount = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeKanjiEpisodeRunWithCountTagFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeKanjiCount >= 0 && proveFiles([nativeKanjiCount]).verdict === 'verified') {
      return chosen([nativeKanjiCount], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeKanjiCount ? [index] : []))
    }
    const nativeFolderLead = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeTitleFolderLeadingNumberedExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeFolderLead >= 0 && proveFiles([nativeFolderLead]).verdict === 'verified') {
      return chosen([nativeFolderLead], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeFolderLead ? [index] : []))
    }
    const yrBareDash = !filenameVerified && opts.target && opts.candidate
      ? standaloneYearRangeBareEpisodeDashTitleExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrBareDash >= 0 && proveFiles([yrBareDash]).verdict === 'verified') {
      return chosen([yrBareDash], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrBareDash ? [index] : []))
    }
    const soleCompPd = !filenameVerified && opts.target && opts.candidate
      ? parentPackSoleCompiledPictureDramaInExtrasSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleCompPd >= 0 && proveFiles([soleCompPd]).verdict === 'verified') {
      return chosen([soleCompPd], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleCompPd ? [index] : []))
    }
    const parentOwnSp = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackExtraSubfolderExactOwnTitleSpecialFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentOwnSp >= 0 && proveFiles([parentOwnSp]).verdict === 'verified') {
      return chosen([parentOwnSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentOwnSp ? [index] : []))
    }
    const parentBdSpRun = !filenameVerified && opts.target && opts.candidate
      ? parentBdPackVideoExtrasSubfolderExactSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentBdSpRun >= 0 && proveFiles([parentBdSpRun]).verdict === 'verified') {
      return chosen([parentBdSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentBdSpRun ? [index] : []))
    }
    const anthMovieComp = !filenameVerified && opts.target && opts.candidate
      ? anthologyMultiSegmentMovieExactTitleYearCompiledSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (anthMovieComp >= 0 && proveFiles([anthMovieComp]).verdict === 'verified') {
      return chosen([anthMovieComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthMovieComp ? [index] : []))
    }
    const multiOvaComp = !filenameVerified && opts.target && opts.candidate
      ? standaloneMultiEpOvaNoSerialRelationsCompiledSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiOvaComp >= 0 && proveFiles([multiOvaComp]).verdict === 'verified') {
      return chosen([multiOvaComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiOvaComp ? [index] : []))
    }
    const flatYrOvaSeq = !filenameVerified && opts.target && opts.candidate
      ? firstOvaAndDirectSequelOvaCombinedFlatYearPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (flatYrOvaSeq >= 0 && proveFiles([flatYrOvaSeq]).verdict === 'verified') {
      return chosen([flatYrOvaSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== flatYrOvaSeq ? [index] : []))
    }
    const nativeMixRun = !filenameVerified && opts.target && opts.candidate
      ? nativeTitleMixedKanjiAndSpaceNumberedExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeMixRun >= 0 && proveFiles([nativeMixRun]).verdict === 'verified') {
      return chosen([nativeMixRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeMixRun ? [index] : []))
    }
    const bridgeTwoOvaPair = !filenameVerified && opts.target && opts.candidate
      ? bridgeTwoEpOvaVerbatimEpisodeTitlePairInMultiSeasonPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bridgeTwoOvaPair >= 0 && proveFiles([bridgeTwoOvaPair]).verdict === 'verified') {
      return chosen([bridgeTwoOvaPair], names.flatMap((name, index) => isVideoFilePath(name) && index !== bridgeTwoOvaPair ? [index] : []))
    }
    const tvVsMovieS01 = !filenameVerified && opts.target && opts.candidate
      ? soleMultiEpTvVsSingleEpMovieAliasOwnerExactS01RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (tvVsMovieS01 >= 0 && proveFiles([tvVsMovieS01]).verdict === 'verified') {
      return chosen([tvVsMovieS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== tvVsMovieS01 ? [index] : []))
    }
    const longNativeHash = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredLongRunningNativeHashRunWithAltSourceSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (longNativeHash >= 0 && proveFiles([longNativeHash]).verdict === 'verified') {
      return chosen([longNativeHash], names.flatMap((name, index) => isVideoFilePath(name) && index !== longNativeHash ? [index] : []))
    }
    const animeSubExact = !filenameVerified && opts.target && opts.candidate
      ? standaloneVerifiedCandidateAnimeSubfolderExactRunBesideRecapSpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (animeSubExact >= 0 && proveFiles([animeSubExact]).verdict === 'verified') {
      return chosen([animeSubExact], names.flatMap((name, index) => isVideoFilePath(name) && index !== animeSubExact ? [index] : []))
    }
    const ovaBoxSpecific = !filenameVerified && opts.target && opts.candidate
      ? franchiseOvaBoxSpecificOvaTitleBracketedRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaBoxSpecific >= 0 && proveFiles([ovaBoxSpecific]).verdict === 'verified') {
      return chosen([ovaBoxSpecific], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaBoxSpecific ? [index] : []))
    }
    const parentFlatSp = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackFlatExactSpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentFlatSp >= 0 && proveFiles([parentFlatSp]).verdict === 'verified') {
      return chosen([parentFlatSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentFlatSp ? [index] : []))
    }
    const soleTvPairedRecap = !filenameVerified && opts.target && opts.candidate
      ? soleTvCompleteRangeRunWithPairedRecapAndExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleTvPairedRecap >= 0 && proveFiles([soleTvPairedRecap]).verdict === 'verified') {
      return chosen([soleTvPairedRecap], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleTvPairedRecap ? [index] : []))
    }
    const twoEpDistinctPair = !filenameVerified && opts.target && opts.candidate
      ? standaloneTwoEpSpecialDistinctTitlePairFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (twoEpDistinctPair >= 0 && proveFiles([twoEpDistinctPair]).verdict === 'verified') {
      return chosen([twoEpDistinctPair], names.flatMap((name, index) => isVideoFilePath(name) && index !== twoEpDistinctPair ? [index] : []))
    }
    const miniAnimeSpRun = !filenameVerified && opts.target && opts.candidate
      ? franchisePackSeasonSpSubfolderCountedOnMiniAnimeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (miniAnimeSpRun >= 0 && proveFiles([miniAnimeSpRun]).verdict === 'verified') {
      return chosen([miniAnimeSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== miniAnimeSpRun ? [index] : []))
    }
    const multiFolderS01 = !filenameVerified && opts.target && opts.candidate
      ? standaloneMultiFolderPartitionedS01ExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiFolderS01 >= 0 && proveFiles([multiFolderS01]).verdict === 'verified') {
      return chosen([multiFolderS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiFolderS01 ? [index] : []))
    }
    const nativeYrSubHalf = !filenameVerified && opts.target && opts.candidate
      ? nativeTitleUniqueYearSubfolderExactRunBesideHalfEpsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeYrSubHalf >= 0 && proveFiles([nativeYrSubHalf]).verdict === 'verified') {
      return chosen([nativeYrSubHalf], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeYrSubHalf ? [index] : []))
    }
    const s01PreRemakeSum = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonCombinedDirectSequelSpecialsPreRemakeS01ExactSumRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title, releasePublishedAt(opts.candidate)) : -1
    if (s01PreRemakeSum >= 0 && proveFiles([s01PreRemakeSum]).verdict === 'verified') {
      return chosen([s01PreRemakeSum], names.flatMap((name, index) => isVideoFilePath(name) && index !== s01PreRemakeSum ? [index] : []))
    }
    const distinctNativeHash = !filenameVerified && opts.target && opts.candidate
      ? distinctTitledNativeHashRunBesideJapaneseBdExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (distinctNativeHash >= 0 && proveFiles([distinctNativeHash]).verdict === 'verified') {
      return chosen([distinctNativeHash], names.flatMap((name, index) => isVideoFilePath(name) && index !== distinctNativeHash ? [index] : []))
    }
    const pluralSpecCompiled = !filenameVerified && opts.target && opts.candidate
      ? franchisePackDedicatedOwnPluralSpecialsSubfolderSoleCompiledVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pluralSpecCompiled >= 0 && proveFiles([pluralSpecCompiled]).verdict === 'verified') {
      return chosen([pluralSpecCompiled], names.flatMap((name, index) => isVideoFilePath(name) && index !== pluralSpecCompiled ? [index] : []))
    }
    const nativeZeroEpRun = !filenameVerified && opts.target && opts.candidate
      ? nativeZeroIndexedEpisodeRunBesideSpecialEpisodeAndCvExtrasFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeZeroEpRun >= 0 && proveFiles([nativeZeroEpRun]).verdict === 'verified') {
      return chosen([nativeZeroEpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeZeroEpRun ? [index] : []))
    }
    const nativeYrLeaf = !filenameVerified && opts.target && opts.candidate
      ? nativeTitleUniqueYearLeafExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (nativeYrLeaf >= 0 && proveFiles([nativeYrLeaf]).verdict === 'verified') {
      return chosen([nativeYrLeaf], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeYrLeaf ? [index] : []))
    }
    const s1NativeHyphen = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonS1SubfolderNativeTightHyphenExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1NativeHyphen >= 0 && proveFiles([s1NativeHyphen]).verdict === 'verified') {
      return chosen([s1NativeHyphen], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1NativeHyphen ? [index] : []))
    }
    const koreanHwaRun = !filenameVerified && opts.target && opts.candidate
      ? verifiedCandidateKoreanHwaEpisodeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (koreanHwaRun >= 0 && proveFiles([koreanHwaRun]).verdict === 'verified') {
      return chosen([koreanHwaRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== koreanHwaRun ? [index] : []))
    }
    const distinctWordRound = !filenameVerified && opts.target && opts.candidate
      ? franchisePackNumberedDistinctWordSubfolderRoundRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (distinctWordRound >= 0 && proveFiles([distinctWordRound]).verdict === 'verified') {
      return chosen([distinctWordRound], names.flatMap((name, index) => isVideoFilePath(name) && index !== distinctWordRound ? [index] : []))
    }
    const multiChainDotPair = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonChainExactSumContinuousDotRunWithPairedEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiChainDotPair >= 0 && proveFiles([multiChainDotPair]).verdict === 'verified') {
      return chosen([multiChainDotPair], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiChainDotPair ? [index] : []))
    }
    const parentBdCompiledRange = !filenameVerified && opts.target && opts.candidate
      ? parentBdBoxCompiledOwnTitledRangeExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentBdCompiledRange >= 0 && proveFiles([parentBdCompiledRange]).verdict === 'verified') {
      return chosen([parentBdCompiledRange], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentBdCompiledRange ? [index] : []))
    }
    const brandColonMvRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneBrandColonExactSpanRunBesideMvFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (brandColonMvRun >= 0 && proveFiles([brandColonMvRun]).verdict === 'verified') {
      return chosen([brandColonMvRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== brandColonMvRun ? [index] : []))
    }
    const sharedColonSeqSingle = !filenameVerified && opts.target && opts.candidate
      ? sharedColonHeadSequelSeasonSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (sharedColonSeqSingle >= 0 && proveFiles([sharedColonSeqSingle]).verdict === 'verified') {
      return chosen([sharedColonSeqSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== sharedColonSeqSingle ? [index] : []))
    }
    const compiledExtrasOwnSub = !filenameVerified && opts.target && opts.candidate
      ? singleVideoCompiledExtrasUniqueOwnSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (compiledExtrasOwnSub >= 0 && proveFiles([compiledExtrasOwnSub]).verdict === 'verified') {
      return chosen([compiledExtrasOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== compiledExtrasOwnSub ? [index] : []))
    }
    const preqChainOffsetBatch = !filenameVerified && opts.target && opts.candidate
      ? prequelChainOffsetContinuousBatchRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqChainOffsetBatch >= 0 && proveFiles([preqChainOffsetBatch]).verdict === 'verified') {
      return chosen([preqChainOffsetBatch], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqChainOffsetBatch ? [index] : []))
    }
    const franParenDiscRun = !filenameVerified && opts.target && opts.candidate
      ? franchisePackOwnSubtitleSubfolderDiscEpisodeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franParenDiscRun >= 0 && proveFiles([franParenDiscRun]).verdict === 'verified') {
      return chosen([franParenDiscRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== franParenDiscRun ? [index] : []))
    }
    const multiSeasonUnsuffixedRun = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonFirstSeasonUnsuffixedTitleSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiSeasonUnsuffixedRun >= 0 && proveFiles([multiSeasonUnsuffixedRun]).verdict === 'verified') {
      return chosen([multiSeasonUnsuffixedRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiSeasonUnsuffixedRun ? [index] : []))
    }
    const parentBdSpMiniRun = !filenameVerified && opts.target && opts.candidate
      ? parentBdBoxSpTaggedMiniAnimeOrTheaterExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentBdSpMiniRun >= 0 && proveFiles([parentBdSpMiniRun]).verdict === 'verified') {
      return chosen([parentBdSpMiniRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentBdSpMiniRun ? [index] : []))
    }
    const franSpecOwnSubRun = !filenameVerified && opts.target && opts.candidate
      ? franchisePackSpecialsOwnTitleSubfolderExactTrailingEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSpecOwnSubRun >= 0 && proveFiles([franSpecOwnSubRun]).verdict === 'verified') {
      return chosen([franSpecOwnSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSpecOwnSubRun ? [index] : []))
    }
    const parentOmakeTheater = !filenameVerified && opts.target && opts.candidate
      ? parentTvPackExtrasSubfolderSoleCompiledOmakeTheaterFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentOmakeTheater >= 0 && proveFiles([parentOmakeTheater]).verdict === 'verified') {
      return chosen([parentOmakeTheater], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentOmakeTheater ? [index] : []))
    }
    const ownSpecBesideExtraEd = !filenameVerified && opts.target && opts.candidate
      ? ownTitleSpecialExactRunBesideSequelExtraEditionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSpecBesideExtraEd >= 0 && proveFiles([ownSpecBesideExtraEd]).verdict === 'verified') {
      return chosen([ownSpecBesideExtraEd], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSpecBesideExtraEd ? [index] : []))
    }
    const s1PartContBatch = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonPartContinuousBatchFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (s1PartContBatch >= 0 && proveFiles([s1PartContBatch]).verdict === 'verified') {
      return chosen([s1PartContBatch], names.flatMap((name, index) => isVideoFilePath(name) && index !== s1PartContBatch ? [index] : []))
    }
    const contAllSeriesTvAbs = !filenameVerified && opts.target && opts.candidate
      ? continuousAllSeriesTvAbsoluteRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (contAllSeriesTvAbs >= 0 && proveFiles([contAllSeriesTvAbs]).verdict === 'verified') {
      return chosen([contAllSeriesTvAbs], names.flatMap((name, index) => isVideoFilePath(name) && index !== contAllSeriesTvAbs ? [index] : []))
    }
    const multiSeasonPrefSubSxe = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonPrefixedSeasonSubtitleSubfolderExactSxeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiSeasonPrefSubSxe >= 0 && proveFiles([multiSeasonPrefSubSxe]).verdict === 'verified') {
      return chosen([multiSeasonPrefSubSxe], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiSeasonPrefSubSxe ? [index] : []))
    }
    const parentFlatOmake = !filenameVerified && opts.target && opts.candidate
      ? parentPackFlatOwnOmakeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentFlatOmake >= 0 && proveFiles([parentFlatOmake]).verdict === 'verified') {
      return chosen([parentFlatOmake], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentFlatOmake ? [index] : []))
    }
    const parentPdExact = !filenameVerified && opts.target && opts.candidate
      ? parentSpecialsPictureDramaPdExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentPdExact >= 0 && proveFiles([parentPdExact]).verdict === 'verified') {
      return chosen([parentPdExact], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentPdExact ? [index] : []))
    }
    const standaloneParenNum = !filenameVerified && opts.target && opts.candidate
      ? standaloneOwnTitleParenthesizedNumberExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standaloneParenNum >= 0 && proveFiles([standaloneParenNum]).verdict === 'verified') {
      return chosen([standaloneParenNum], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneParenNum ? [index] : []))
    }
    const tvShortYrShorts = !filenameVerified && opts.target && opts.candidate
      ? tvShortYearTaggedShortsExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (tvShortYrShorts >= 0 && proveFiles([tvShortYrShorts]).verdict === 'verified') {
      return chosen([tvShortYrShorts], names.flatMap((name, index) => isVideoFilePath(name) && index !== tvShortYrShorts ? [index] : []))
    }
    const ownNumGluedEp = !filenameVerified && opts.target && opts.candidate
      ? ownNumberedTitleGluedEpisodeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownNumGluedEp >= 0 && proveFiles([ownNumGluedEp]).verdict === 'verified') {
      return chosen([ownNumGluedEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownNumGluedEp ? [index] : []))
    }
    const preqSubSplitCont = !filenameVerified && opts.target && opts.candidate
      ? directPrequelOwnSubtitleSplitPartContinuousEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqSubSplitCont >= 0 && proveFiles([preqSubSplitCont]).verdict === 'verified') {
      return chosen([preqSubSplitCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSubSplitCont ? [index] : []))
    }
    const seqPremYrSxe = !filenameVerified && opts.target && opts.candidate
      ? sequelBatchSeriesPremiereYearFolderExactSxeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqPremYrSxe >= 0 && proveFiles([seqPremYrSxe]).verdict === 'verified') {
      return chosen([seqPremYrSxe], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqPremYrSxe ? [index] : []))
    }
    const standNatKanjiVer = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeKanjiEpisodeRunWithVersionTagFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standNatKanjiVer >= 0 && proveFiles([standNatKanjiVer]).verdict === 'verified') {
      return chosen([standNatKanjiVer], names.flatMap((name, index) => isVideoFilePath(name) && index !== standNatKanjiVer ? [index] : []))
    }
    const yrDisambigNatSp = !filenameVerified && opts.target && opts.candidate
      ? yearDisambiguatedSequelNativeSpaceNumberedExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrDisambigNatSp >= 0 && proveFiles([yrDisambigNatSp]).verdict === 'verified') {
      return chosen([yrDisambigNatSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrDisambigNatSp ? [index] : []))
    }
    const standPrefSpanS01 = !filenameVerified && opts.target && opts.candidate
      ? standaloneDeclaredPrefixSpanExactS01RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standPrefSpanS01 >= 0 && proveFiles([standPrefSpanS01]).verdict === 'verified') {
      return chosen([standPrefSpanS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== standPrefSpanS01 ? [index] : []))
    }
    const standLongFinalOva = !filenameVerified && opts.target && opts.candidate
      ? standaloneLongTitleDistinctiveFinalWordOvaExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standLongFinalOva >= 0 && proveFiles([standLongFinalOva]).verdict === 'verified') {
      return chosen([standLongFinalOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== standLongFinalOva ? [index] : []))
    }
    const seqS1S2Comm = !filenameVerified && opts.target && opts.candidate
      ? sequelCombinedS1PlusS2ContinuousWithCommentaryExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqS1S2Comm >= 0 && proveFiles([seqS1S2Comm]).verdict === 'verified') {
      return chosen([seqS1S2Comm], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqS1S2Comm ? [index] : []))
    }
    const yrNumIncompEp = !filenameVerified && opts.target && opts.candidate
      ? yearAnchoredNumberedOwnTitleIncompleteBatchExactEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrNumIncompEp >= 0 && proveFiles([yrNumIncompEp]).verdict === 'verified') {
      return chosen([yrNumIncompEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrNumIncompEp ? [index] : []))
    }
    const standYrS01Extras = !filenameVerified && opts.target && opts.candidate
      ? standaloneYearAnchoredS01WithExtrasExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standYrS01Extras >= 0 && proveFiles([standYrS01Extras]).verdict === 'verified') {
      return chosen([standYrS01Extras], names.flatMap((name, index) => isVideoFilePath(name) && index !== standYrS01Extras ? [index] : []))
    }
    const standCompRange = !filenameVerified && opts.target && opts.candidate
      ? standaloneCompiledEpisodeRangePartitionFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standCompRange >= 0 && proveFiles([standCompRange]).verdict === 'verified') {
      return chosen([standCompRange], names.flatMap((name, index) => isVideoFilePath(name) && index !== standCompRange ? [index] : []))
    }
    const standLangAlias = !filenameVerified && opts.target && opts.candidate
      ? standaloneOwnTitleLangFolderTorrentAliasEpisodeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standLangAlias >= 0 && proveFiles([standLangAlias]).verdict === 'verified') {
      return chosen([standLangAlias], names.flatMap((name, index) => isVideoFilePath(name) && index !== standLangAlias ? [index] : []))
    }
    const standCjkFlat = !filenameVerified && opts.target && opts.candidate
      ? standaloneTorrentDeclaredCjkAliasFlatNearCompleteRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standCjkFlat >= 0 && proveFiles([standCjkFlat]).verdict === 'verified') {
      return chosen([standCjkFlat], names.flatMap((name, index) => isVideoFilePath(name) && index !== standCjkFlat ? [index] : []))
    }
    const seqSingleEpsSub = !filenameVerified && opts.target && opts.candidate
      ? sequelOwnTitleSingleEpsSubfolderTorrentAliasEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqSingleEpsSub >= 0 && proveFiles([seqSingleEpsSub]).verdict === 'verified') {
      return chosen([seqSingleEpsSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqSingleEpsSub ? [index] : []))
    }
    const seqMultiExactMerged = !filenameVerified && opts.target && opts.candidate
      ? sequelMultiSeasonDeclaredExactSumRangeWithMergedEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqMultiExactMerged >= 0 && proveFiles([seqMultiExactMerged]).verdict === 'verified') {
      return chosen([seqMultiExactMerged], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqMultiExactMerged ? [index] : []))
    }
    const standKanjiLeadEp = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeKanjiLeadingEpTrailingAliasExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standKanjiLeadEp >= 0 && proveFiles([standKanjiLeadEp]).verdict === 'verified') {
      return chosen([standKanjiLeadEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== standKanjiLeadEp ? [index] : []))
    }
    const seqOngoingCont = !filenameVerified && opts.target && opts.candidate
      ? sequelOngoingContinuousDeclaredRangeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqOngoingCont >= 0 && proveFiles([seqOngoingCont]).verdict === 'verified') {
      return chosen([seqOngoingCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqOngoingCont ? [index] : []))
    }
    const bundledShortFeat = !filenameVerified && opts.target && opts.candidate
      ? bundledTwoWorkOwnExactTitleCompiledShortFeatureFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bundledShortFeat >= 0 && proveFiles([bundledShortFeat]).verdict === 'verified') {
      return chosen([bundledShortFeat], names.flatMap((name, index) => isVideoFilePath(name) && index !== bundledShortFeat ? [index] : []))
    }
    const cjkOrdRemake = !filenameVerified && opts.target && opts.candidate
      ? cjkSeriesOrdinalRemakeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (cjkOrdRemake >= 0 && proveFiles([cjkOrdRemake]).verdict === 'verified') {
      return chosen([cjkOrdRemake], names.flatMap((name, index) => isVideoFilePath(name) && index !== cjkOrdRemake ? [index] : []))
    }
    const typoLeafRun = !filenameVerified && opts.target && opts.candidate
      ? ownTitleExactFolderSingleCharTypoLeafExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (typoLeafRun >= 0 && proveFiles([typoLeafRun]).verdict === 'verified') {
      return chosen([typoLeafRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== typoLeafRun ? [index] : []))
    }
    const standCompCov = !filenameVerified && opts.target && opts.candidate
      ? standaloneOwnTitleCompiledRangesFullCoverageFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standCompCov >= 0 && proveFiles([standCompCov]).verdict === 'verified') {
      return chosen([standCompCov], names.flatMap((name, index) => isVideoFilePath(name) && index !== standCompCov ? [index] : []))
    }
    const standShortKanji = !filenameVerified && opts.target && opts.candidate
      ? standaloneShortNativeAliasParenthesizedKanjiEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standShortKanji >= 0 && proveFiles([standShortKanji]).verdict === 'verified') {
      return chosen([standShortKanji], names.flatMap((name, index) => isVideoFilePath(name) && index !== standShortKanji ? [index] : []))
    }
    const ownPartialSpan = !filenameVerified && opts.target && opts.candidate
      ? ownTitleDeclaredPartialSpanExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownPartialSpan >= 0 && proveFiles([ownPartialSpan]).verdict === 'verified') {
      return chosen([ownPartialSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownPartialSpan ? [index] : []))
    }
    const omitAnimeLeaf = !filenameVerified && opts.target && opts.candidate
      ? exactOwnTitleOmittedGenericAnimeWordLeafExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (omitAnimeLeaf >= 0 && proveFiles([omitAnimeLeaf]).verdict === 'verified') {
      return chosen([omitAnimeLeaf], names.flatMap((name, index) => isVideoFilePath(name) && index !== omitAnimeLeaf ? [index] : []))
    }
    const multiRomanSub = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonUnicodeRomanSubfolderExactEpFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiRomanSub >= 0 && proveFiles([multiRomanSub]).verdict === 'verified') {
      return chosen([multiRomanSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiRomanSub ? [index] : []))
    }
    const seqArbSpan = !filenameVerified && opts.target && opts.candidate
      ? sequelContinuousArbitraryStartSpanExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqArbSpan >= 0 && proveFiles([seqArbSpan]).verdict === 'verified') {
      return chosen([seqArbSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqArbSpan ? [index] : []))
    }
    const soleFullComp = !filenameVerified && opts.target && opts.candidate
      ? soleTorrentAliasFullSeasonRangeCompilationSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (soleFullComp >= 0 && proveFiles([soleFullComp]).verdict === 'verified') {
      return chosen([soleFullComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleFullComp ? [index] : []))
    }
    const colonSubOwn = !filenameVerified && opts.target && opts.candidate
      ? colonSubtitleOwnExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (colonSubOwn >= 0 && proveFiles([colonSubOwn]).verdict === 'verified') {
      return chosen([colonSubOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonSubOwn ? [index] : []))
    }
    const ownFoldNative = !filenameVerified && opts.target && opts.candidate
      ? ownTitleExactFolderFullwidthNativeExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownFoldNative >= 0 && proveFiles([ownFoldNative]).verdict === 'verified') {
      return chosen([ownFoldNative], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownFoldNative ? [index] : []))
    }
    const seqNativePinyin = !filenameVerified && opts.target && opts.candidate
      ? sequelNativeSeasonTitleExactSpacedPinyinRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqNativePinyin >= 0 && proveFiles([seqNativePinyin]).verdict === 'verified') {
      return chosen([seqNativePinyin], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqNativePinyin ? [index] : []))
    }
    const ownLocEpWord = !filenameVerified && opts.target && opts.candidate
      ? standaloneOwnTitleFolderLocalizedEpWordExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownLocEpWord >= 0 && proveFiles([ownLocEpWord]).verdict === 'verified') {
      return chosen([ownLocEpWord], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownLocEpWord ? [index] : []))
    }
    const bareSeasonCont = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonBareSeasonSubfolderContinuousNativeRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bareSeasonCont >= 0 && proveFiles([bareSeasonCont]).verdict === 'verified') {
      return chosen([bareSeasonCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== bareSeasonCont ? [index] : []))
    }
    const ultraShortYr = !filenameVerified && opts.target && opts.candidate
      ? ultraShortTitleNativeAndPremiereYearExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ultraShortYr >= 0 && proveFiles([ultraShortYr]).verdict === 'verified') {
      return chosen([ultraShortYr], names.flatMap((name, index) => isVideoFilePath(name) && index !== ultraShortYr ? [index] : []))
    }
    const spinVolMulti = !filenameVerified && opts.target && opts.candidate
      ? franchiseSpinoffVolOrdinalMultiSeasonSxeSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (spinVolMulti >= 0 && proveFiles([spinVolMulti]).verdict === 'verified') {
      return chosen([spinVolMulti], names.flatMap((name, index) => isVideoFilePath(name) && index !== spinVolMulti ? [index] : []))
    }
    const ownNatFullComp = !filenameVerified && opts.target && opts.candidate
      ? ownNativeTitleFullSpanCompiledSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownNatFullComp >= 0 && proveFiles([ownNatFullComp]).verdict === 'verified') {
      return chosen([ownNatFullComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownNatFullComp ? [index] : []))
    }
    const natZeroSpanEx = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeZeroIndexedDeclaredSpanBesideExtrasRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (natZeroSpanEx >= 0 && proveFiles([natZeroSpanEx]).verdict === 'verified') {
      return chosen([natZeroSpanEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== natZeroSpanEx ? [index] : []))
    }
    const plusBundleShort = !filenameVerified && opts.target && opts.candidate
      ? bundledPlusPackSoleExactOwnTitleCompiledShortFeatureFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (plusBundleShort >= 0 && proveFiles([plusBundleShort]).verdict === 'verified') {
      return chosen([plusBundleShort], names.flatMap((name, index) => isVideoFilePath(name) && index !== plusBundleShort ? [index] : []))
    }
    const natExactFoldEp = !filenameVerified && opts.target && opts.candidate
      ? standaloneNativeExactFolderAndLeafTitleDashEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (natExactFoldEp >= 0 && proveFiles([natExactFoldEp]).verdict === 'verified') {
      return chosen([natExactFoldEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== natExactFoldEp ? [index] : []))
    }
    const yrMultiEdOwn = !filenameVerified && opts.target && opts.candidate
      ? franchiseYearRangeMultiEditionExactOwnTitleSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (yrMultiEdOwn >= 0 && proveFiles([yrMultiEdOwn]).verdict === 'verified') {
      return chosen([yrMultiEdOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrMultiEdOwn ? [index] : []))
    }
    const seqPreqYrCont = !filenameVerified && opts.target && opts.candidate
      ? sequelPrequelCombinedYearRangePackOwnTitledContinuousRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqPreqYrCont >= 0 && proveFiles([seqPreqYrCont]).verdict === 'verified') {
      return chosen([seqPreqYrCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqPreqYrCont ? [index] : []))
    }
    const ownSpanNatS01 = !filenameVerified && opts.target && opts.candidate
      ? ownTitleDeclaredSpanNativeS01KanjiEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownSpanNatS01 >= 0 && proveFiles([ownSpanNatS01]).verdict === 'verified') {
      return chosen([ownSpanNatS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownSpanNatS01 ? [index] : []))
    }
    const bdBoxSpPrefix = !filenameVerified && opts.target && opts.candidate
      ? parentBdBoxSpTaggedUniqueWordPrefixExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bdBoxSpPrefix >= 0 && proveFiles([bdBoxSpPrefix]).verdict === 'verified') {
      return chosen([bdBoxSpPrefix], names.flatMap((name, index) => isVideoFilePath(name) && index !== bdBoxSpPrefix ? [index] : []))
    }
    const seqAmpRoman = !filenameVerified && opts.target && opts.candidate
      ? sequelCombinedAmpersandSeasonsUnicodeRomanSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqAmpRoman >= 0 && proveFiles([seqAmpRoman]).verdict === 'verified') {
      return chosen([seqAmpRoman], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqAmpRoman ? [index] : []))
    }
    const multiFlatKanji = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonFlatFolderNativeSeasonKanjiEpExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (multiFlatKanji >= 0 && proveFiles([multiFlatKanji]).verdict === 'verified') {
      return chosen([multiFlatKanji], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiFlatKanji ? [index] : []))
    }
    const origSameTitleSeq = !filenameVerified && opts.target && opts.candidate
      ? originalSeriesSameTitleSequelExactCountRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (origSameTitleSeq >= 0 && proveFiles([origSameTitleSeq]).verdict === 'verified') {
      return chosen([origSameTitleSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== origSameTitleSeq ? [index] : []))
    }
    const seqMultiSxeCont = !filenameVerified && opts.target && opts.candidate
      ? sequelMultiSeasonPrefixedSxeContinuousRunSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqMultiSxeCont >= 0 && proveFiles([seqMultiSxeCont]).verdict === 'verified') {
      return chosen([seqMultiSxeCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqMultiSxeCont ? [index] : []))
    }
    const standaloneYrMultiEd = !filenameVerified && opts.target && opts.candidate
      ? standaloneYearAnchoredMultiEditionSingleFileRunSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (standaloneYrMultiEd >= 0 && proveFiles([standaloneYrMultiEd]).verdict === 'verified') {
      return chosen([standaloneYrMultiEd], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneYrMultiEd ? [index] : []))
    }
    const firstPreColonSpan = !filenameVerified && opts.target && opts.candidate
      ? firstSeasonPreColonHeadDeclaredPartialSpanExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (firstPreColonSpan >= 0 && proveFiles([firstPreColonSpan]).verdict === 'verified') {
      return chosen([firstPreColonSpan], names.flatMap((name, index) => isVideoFilePath(name) && index !== firstPreColonSpan ? [index] : []))
    }
    const seqAmpPairKanji = !filenameVerified && opts.target && opts.candidate
      ? sequelAmpersandPrequelPairedTitleContinuousKanjiEpExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqAmpPairKanji >= 0 && proveFiles([seqAmpPairKanji]).verdict === 'verified') {
      return chosen([seqAmpPairKanji], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqAmpPairKanji ? [index] : []))
    }
    const ownDualScriptOva = !filenameVerified && opts.target && opts.candidate
      ? ownDualScriptTitleCompleteOvaKanjiEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownDualScriptOva >= 0 && proveFiles([ownDualScriptOva]).verdict === 'verified') {
      return chosen([ownDualScriptOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownDualScriptOva ? [index] : []))
    }
    const equalCountMultiS = !filenameVerified && opts.target && opts.candidate
      ? equalCountMultiSeasonDeclaredTotalEpRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (equalCountMultiS >= 0 && proveFiles([equalCountMultiS]).verdict === 'verified') {
      return chosen([equalCountMultiS], names.flatMap((name, index) => isVideoFilePath(name) && index !== equalCountMultiS ? [index] : []))
    }
    const bdBoxSpZeroIdx = !filenameVerified && opts.target && opts.candidate
      ? parentBdBoxSpTaggedZeroIndexedExactExtraRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bdBoxSpZeroIdx >= 0 && proveFiles([bdBoxSpZeroIdx]).verdict === 'verified') {
      return chosen([bdBoxSpZeroIdx], names.flatMap((name, index) => isVideoFilePath(name) && index !== bdBoxSpZeroIdx ? [index] : []))
    }
    const seqUniqCntBare = !filenameVerified && opts.target && opts.candidate
      ? sequelUniqueEpisodeCountBareTitleDeclaredSpanExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqUniqCntBare >= 0 && proveFiles([seqUniqCntBare]).verdict === 'verified') {
      return chosen([seqUniqCntBare], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqUniqCntBare ? [index] : []))
    }
    const seqContLongS01 = !filenameVerified && opts.target && opts.candidate
      ? sequelContinuousMultiSeasonDeclaredLongSpanS01AbsRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqContLongS01 >= 0 && proveFiles([seqContLongS01]).verdict === 'verified') {
      return chosen([seqContLongS01], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqContLongS01 ? [index] : []))
    }
    const dualScriptPostColon = !filenameVerified && opts.target && opts.candidate
      ? standaloneDualScriptTorrentPostColonSubtitleExactS01RunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (dualScriptPostColon >= 0 && proveFiles([dualScriptPostColon]).verdict === 'verified') {
      return chosen([dualScriptPostColon], names.flatMap((name, index) => isVideoFilePath(name) && index !== dualScriptPostColon ? [index] : []))
    }
    const saisonSubNatEp = !filenameVerified && opts.target && opts.candidate
      ? multiSeasonLocalizedSaisonSubfolderNativeSeasonEpExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (saisonSubNatEp >= 0 && proveFiles([saisonSubNatEp]).verdict === 'verified') {
      return chosen([saisonSubNatEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== saisonSubNatEp ? [index] : []))
    }
    const exactNatSubKanji = !filenameVerified && opts.target && opts.candidate
      ? franchisePackExactNativeTitleSubfolderKanjiEpExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (exactNatSubKanji >= 0 && proveFiles([exactNatSubKanji]).verdict === 'verified') {
      return chosen([exactNatSubKanji], names.flatMap((name, index) => isVideoFilePath(name) && index !== exactNatSubKanji ? [index] : []))
    }
    const postColonRomanI = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionPostColonSubtitleRomanISubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (postColonRomanI >= 0 && proveFiles([postColonRomanI]).verdict === 'verified') {
      return chosen([postColonRomanI], names.flatMap((name, index) => isVideoFilePath(name) && index !== postColonRomanI ? [index] : []))
    }
    const bdBoxMiniPlusOne = !filenameVerified && opts.target && opts.candidate
      ? parentBdBoxSpTaggedMiniExtraPlusOneRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bdBoxMiniPlusOne >= 0 && proveFiles([bdBoxMiniPlusOne]).verdict === 'verified') {
      return chosen([bdBoxMiniPlusOne], names.flatMap((name, index) => isVideoFilePath(name) && index !== bdBoxMiniPlusOne ? [index] : []))
    }
    const pipeAliasPrefix = !filenameVerified && opts.target && opts.candidate
      ? ownTitleMultiEditionPipeAliasPrefixExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (pipeAliasPrefix >= 0 && proveFiles([pipeAliasPrefix]).verdict === 'verified') {
      return chosen([pipeAliasPrefix], names.flatMap((name, index) => isVideoFilePath(name) && index !== pipeAliasPrefix ? [index] : []))
    }
    const preqTvSpBdBox = !filenameVerified && opts.target && opts.candidate
      ? prequelTvPlusUnairedSpecialsExactSumContinuousBdBoxRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqTvSpBdBox >= 0 && proveFiles([preqTvSpBdBox]).verdict === 'verified') {
      return chosen([preqTvSpBdBox], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqTvSpBdBox ? [index] : []))
    }
    const parentMovQual = !filenameVerified && opts.target && opts.candidate
      ? parentMoviePackOwnQualifierExtraFile(names, opts.target, opts.candidate?.title) : -1
    if (parentMovQual >= 0 && proveFiles([parentMovQual]).verdict === 'verified') {
      return chosen([parentMovQual], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentMovQual ? [index] : []))
    }
    const ownLitSubEp = !filenameVerified && opts.target && opts.candidate
      ? ownLiteralTitledSubfolderEpTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (ownLitSubEp >= 0 && proveFiles([ownLitSubEp]).verdict === 'verified') {
      return chosen([ownLitSubEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownLitSubEp ? [index] : []))
    }
    const preqYrSub = !filenameVerified && opts.target && opts.candidate
      ? prequelYearPackOwnSubtitleKindExtraFile(names, opts.target, opts.candidate?.title) : -1
    if (preqYrSub >= 0 && proveFiles([preqYrSub]).verdict === 'verified') {
      return chosen([preqYrSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqYrSub ? [index] : []))
    }
    const ovaChainSub = !filenameVerified && opts.target && opts.candidate
      ? ovaChainHeadInstallmentSubtitleFile(names, opts.target, opts.candidate?.title) : -1
    if (ovaChainSub >= 0 && proveFiles([ovaChainSub]).verdict === 'verified') {
      return chosen([ovaChainSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaChainSub ? [index] : []))
    }
    const seqBundSub = !filenameVerified && opts.target && opts.candidate
      ? listedSequelBundleOwnNumberedSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqBundSub >= 0 && proveFiles([seqBundSub]).verdict === 'verified') {
      return chosen([seqBundSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqBundSub ? [index] : []))
    }
    const yrSubRun = !filenameVerified && opts.target && opts.candidate
      ? yearTitledSubfolderExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)]) : -1
    if (yrSubRun >= 0 && proveFiles([yrSubRun]).verdict === 'verified') {
      return chosen([yrSubRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== yrSubRun ? [index] : []))
    }
    const sSubCont = !filenameVerified && opts.target && opts.candidate
      ? seasonSubfolderContinuousSpanRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (sSubCont >= 0 && proveFiles([sSubCont]).verdict === 'verified') {
      return chosen([sSubCont], names.flatMap((name, index) => isVideoFilePath(name) && index !== sSubCont ? [index] : []))
    }
    const numSubCol = !filenameVerified && opts.target && opts.candidate
      ? numberedExtraSubseriesCollectionFile(names, opts.target, opts.candidate?.title) : -1
    if (numSubCol >= 0 && proveFiles([numSubCol]).verdict === 'verified') {
      return chosen([numSubCol], names.flatMap((name, index) => isVideoFilePath(name) && index !== numSubCol ? [index] : []))
    }
    const compEdPar = !filenameVerified && opts.target && opts.candidate
      ? compiledEditionOfParentOvaSingleFeatureFile(names, opts.target, opts.candidate?.title) : -1
    if (compEdPar >= 0 && proveFiles([compEdPar]).verdict === 'verified') {
      return chosen([compEdPar], names.flatMap((name, index) => isVideoFilePath(name) && index !== compEdPar ? [index] : []))
    }
    const titlePlusAnime = !filenameVerified && opts.target && opts.candidate
      ? standaloneTitlePlusAnimeSuffixFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (titlePlusAnime >= 0 && proveFiles([titlePlusAnime]).verdict === 'verified') {
      return chosen([titlePlusAnime], names.flatMap((name, index) => isVideoFilePath(name) && index !== titlePlusAnime ? [index] : []))
    }
    const colonShortStory = !filenameVerified && opts.target && opts.candidate
      ? standaloneColonShortStorySingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (colonShortStory >= 0 && proveFiles([colonShortStory]).verdict === 'verified') {
      return chosen([colonShortStory], names.flatMap((name, index) => isVideoFilePath(name) && index !== colonShortStory ? [index] : []))
    }
    const akaParenRun = !filenameVerified && opts.target && opts.candidate
      ? standaloneAkaParentheticalExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (akaParenRun >= 0 && proveFiles([akaParenRun]).verdict === 'verified') {
      return chosen([akaParenRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== akaParenRun ? [index] : []))
    }
    const gluedRun = !filenameVerified && opts.target && opts.candidate
      ? gluedDigitExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (gluedRun >= 0 && proveFiles([gluedRun]).verdict === 'verified') {
      return chosen([gluedRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== gluedRun ? [index] : []))
    }
    const coTitleIdx = !filenameVerified && opts.target && opts.candidate
      ? listedCoTitleAliasMatch(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title, manifest?.name) : -1
    if (coTitleIdx >= 0 && proveFiles([coTitleIdx]).verdict === 'verified') {
      return chosen([coTitleIdx], names.flatMap((name, index) => isVideoFilePath(name) && index !== coTitleIdx ? [index] : []))
    }
    const numMovUniqueSub = !filenameVerified && opts.target && opts.candidate
      ? numberedMovieUniqueSubtitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (numMovUniqueSub >= 0 && proveFiles([numMovUniqueSub]).verdict === 'verified') {
      return chosen([numMovUniqueSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== numMovUniqueSub ? [index] : []))
    }
    const solePreqOva = !filenameVerified && opts.target && opts.candidate
      ? solePrequelTvOvaExactRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (solePreqOva >= 0 && proveFiles([solePreqOva]).verdict === 'verified') {
      return chosen([solePreqOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== solePreqOva ? [index] : []))
    }
    const franColS1 = !filenameVerified && opts.target && opts.candidate
      ? franchiseCollectionSeasonOneRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franColS1 >= 0 && proveFiles([franColS1]).verdict === 'verified') {
      return chosen([franColS1], names.flatMap((name, index) => isVideoFilePath(name) && index !== franColS1 ? [index] : []))
    }
    const seqTvEp0 = !filenameVerified && opts.target && opts.candidate
      ? sequelTvEpisode0OvaFile(names, opts.target, opts.candidate?.title) : -1
    if (seqTvEp0 >= 0 && proveFiles([seqTvEp0]).verdict === 'verified') {
      return chosen([seqTvEp0], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqTvEp0 ? [index] : []))
    }
    const preqPlusSub = !filenameVerified && opts.target && opts.candidate
      ? prequelPlusOwnSubtitleOvaRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqPlusSub >= 0 && proveFiles([preqPlusSub]).verdict === 'verified') {
      return chosen([preqPlusSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqPlusSub ? [index] : []))
    }
    const parentOwnExtraSeq = !filenameVerified && opts.target && opts.candidate
      ? parentPackOwnExtraSubfolderWithSequelRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentOwnExtraSeq >= 0 && proveFiles([parentOwnExtraSeq]).verdict === 'verified') {
      return chosen([parentOwnExtraSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentOwnExtraSeq ? [index] : []))
    }
    const parentMovSubSpec = !filenameVerified && opts.target && opts.candidate
      ? parentMoviePackRootSubtitleSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (parentMovSubSpec >= 0 && proveFiles([parentMovSubSpec]).verdict === 'verified') {
      return chosen([parentMovSubSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentMovSubSpec ? [index] : []))
    }
    const altTvSoleMov = !filenameVerified && opts.target && opts.candidate
      ? franchisePackAlternativeTvTitleSoleMovieFile(names, opts.target, opts.candidate?.title) : -1
    if (altTvSoleMov >= 0 && proveFiles([altTvSoleMov]).verdict === 'verified') {
      return chosen([altTvSoleMov], names.flatMap((name, index) => isVideoFilePath(name) && index !== altTvSoleMov ? [index] : []))
    }
    const parentExtraWord = !filenameVerified && opts.target && opts.candidate
      ? parentPackExtraWordSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentExtraWord >= 0 && proveFiles([parentExtraWord]).verdict === 'verified') {
      return chosen([parentExtraWord], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentExtraWord ? [index] : []))
    }
    const partMovSeries = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? partNumberedMovieSeriesFile(names, opts.target, opts.candidate?.title) : -1
    if (partMovSeries >= 0 && proveFiles([partMovSeries]).verdict === 'verified') {
      return chosen([partMovSeries], names.flatMap((name, index) => isVideoFilePath(name) && index !== partMovSeries ? [index] : []))
    }
    const parentSubSpec = !filenameVerified && opts.target && opts.candidate
      ? parentPackSubtitleSpecialsSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentSubSpec >= 0 && proveFiles([parentSubSpec]).verdict === 'verified') {
      return chosen([parentSubSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSubSpec ? [index] : []))
    }
    const seasonOwnStem = !filenameVerified && opts.target && opts.candidate
      ? franchiseSeasonExtrasOwnStemRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seasonOwnStem >= 0 && proveFiles([seasonOwnStem]).verdict === 'verified') {
      return chosen([seasonOwnStem], names.flatMap((name, index) => isVideoFilePath(name) && index !== seasonOwnStem ? [index] : []))
    }
    const bonusOwnWord = !filenameVerified && opts.target && opts.candidate
      ? franchisePackParentAndOwnWordBonusRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (bonusOwnWord >= 0 && proveFiles([bonusOwnWord]).verdict === 'verified') {
      return chosen([bonusOwnWord], names.flatMap((name, index) => isVideoFilePath(name) && index !== bonusOwnWord ? [index] : []))
    }
    const movVerbSub = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? franchiseMovieVerbatimSubtitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (movVerbSub >= 0 && proveFiles([movVerbSub]).verdict === 'verified') {
      return chosen([movVerbSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== movVerbSub ? [index] : []))
    }
    const preColonQual = !filenameVerified && opts.target && opts.candidate
      ? parentPackOwnQualifierPreColonExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preColonQual >= 0 && proveFiles([preColonQual]).verdict === 'verified') {
      return chosen([preColonQual], names.flatMap((name, index) => isVideoFilePath(name) && index !== preColonQual ? [index] : []))
    }
    const parentMovOwn = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? parentTitledMovieListingOwnTitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (parentMovOwn >= 0 && proveFiles([parentMovOwn]).verdict === 'verified') {
      return chosen([parentMovOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentMovOwn ? [index] : []))
    }
    const numFranMovSub = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? numberedFranchiseMovieSubtitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (numFranMovSub >= 0 && proveFiles([numFranMovSub]).verdict === 'verified') {
      return chosen([numFranMovSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== numFranMovSub ? [index] : []))
    }
    const ovaChainSeason = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target && opts.candidate
      ? ovaChainSeasonPackContiguousRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ovaChainSeason >= 0 && proveFiles([ovaChainSeason]).verdict === 'verified') {
      return chosen([ovaChainSeason], names.flatMap((name, index) => isVideoFilePath(name) && index !== ovaChainSeason ? [index] : []))
    }
    const parentPlusBonus = !filenameVerified && opts.target && opts.candidate
      ? parentPackPlusBonusOwnLiteralExtraFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentPlusBonus >= 0 && proveFiles([parentPlusBonus]).verdict === 'verified') {
      return chosen([parentPlusBonus], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentPlusBonus ? [index] : []))
    }
    const parentFranOwnSub = !filenameVerified && opts.target && opts.candidate
      ? parentPackFranchiseHeadOwnSubtitleExtraFile(names, opts.target, opts.candidate?.title) : -1
    if (parentFranOwnSub >= 0 && proveFiles([parentFranOwnSub]).verdict === 'verified') {
      return chosen([parentFranOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentFranOwnSub ? [index] : []))
    }
    const preqBareSub = !filenameVerified && opts.target && opts.candidate
      ? prequelBarePackOwnLiteralSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqBareSub >= 0 && proveFiles([preqBareSub]).verdict === 'verified') {
      return chosen([preqBareSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqBareSub ? [index] : []))
    }
    const franMovYrSpec = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? franchiseMoviePackExactOwnTitleYearSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (franMovYrSpec >= 0 && proveFiles([franMovYrSpec]).verdict === 'verified') {
      return chosen([franMovYrSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== franMovYrSpec ? [index] : []))
    }
    const franMovYrSub = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? franchiseMoviePackYearSubtitleFile(names, opts.target, opts.candidate?.title) : -1
    if (franMovYrSub >= 0 && proveFiles([franMovYrSub]).verdict === 'verified') {
      return chosen([franMovYrSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== franMovYrSub ? [index] : []))
    }
    const coTitleExtraRun = !filenameVerified && opts.target && opts.candidate
      ? coTitleExactExtraRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (coTitleExtraRun >= 0 && proveFiles([coTitleExtraRun]).verdict === 'verified') {
      return chosen([coTitleExtraRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== coTitleExtraRun ? [index] : []))
    }
    const parentAltSubExtraRun = !filenameVerified && opts.target && opts.candidate
      ? parentAltHeadUniqueSubtitleExtraRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentAltSubExtraRun >= 0 && proveFiles([parentAltSubExtraRun]).verdict === 'verified') {
      return chosen([parentAltSubExtraRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentAltSubExtraRun ? [index] : []))
    }
    if (!filenameVerified && formatOf(opts.target) === 'MOVIE' && Number(opts.target?.episodes) >= 2 && opts.target && opts.candidate) {
      const loneVids = names.flatMap((name, index) => isVideoFilePath(name) ? [index] : [])
      if (loneVids.length === 1 && proveFiles([loneVids[0]]).verdict === 'verified') {
        return chosen([loneVids[0]], [])
      }
    }
    const multiSpecSynSingle = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? multiEpSpecialExactOwnSynonymSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (multiSpecSynSingle >= 0 && proveFiles([multiSpecSynSingle]).verdict === 'verified') {
      return chosen([multiSpecSynSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== multiSpecSynSingle ? [index] : []))
    }
    const arcRangeSub = !filenameVerified && opts.target && opts.candidate
      ? arcRangeNamedSubfolderOwnSubtitleRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (arcRangeSub >= 0 && proveFiles([arcRangeSub]).verdict === 'verified') {
      return chosen([arcRangeSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== arcRangeSub ? [index] : []))
    }
    const parentPlusOneSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackPlusOneLabeledSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (parentPlusOneSp >= 0 && proveFiles([parentPlusOneSp]).verdict === 'verified') {
      return chosen([parentPlusOneSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentPlusOneSp ? [index] : []))
    }
    const parentCompiledPd = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackSoleCompiledPluralPictureDramasFile(names, opts.target, opts.candidate?.title) : -1
    if (parentCompiledPd >= 0 && proveFiles([parentCompiledPd]).verdict === 'verified') {
      return chosen([parentCompiledPd], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentCompiledPd ? [index] : []))
    }
    const franOvaPairSeq = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchisePackOvaSubfolderPrequelPairSequelExtraFile(names, opts.target, opts.candidate?.title) : -1
    if (franOvaPairSeq >= 0 && proveFiles([franOvaPairSeq]).verdict === 'verified') {
      return chosen([franOvaPairSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOvaPairSeq ? [index] : []))
    }
    const parentSpSlotRun = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackSpecialSlotRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentSpSlotRun >= 0 && proveFiles([parentSpSlotRun]).verdict === 'verified') {
      return chosen([parentSpSlotRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSpSlotRun ? [index] : []))
    }
    const containsCompleteOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target && opts.candidate
      ? containsEarlierOvaCompleteEditionFile(names, opts.target, opts.candidate?.title) : -1
    if (containsCompleteOva >= 0 && proveFiles([containsCompleteOva]).verdict === 'verified') {
      return chosen([containsCompleteOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== containsCompleteOva ? [index] : []))
    }
    const parentOwnLitSub = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentPackOwnLiteralSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentOwnLitSub >= 0 && proveFiles([parentOwnLitSub]).verdict === 'verified') {
      return chosen([parentOwnLitSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentOwnLitSub ? [index] : []))
    }
    const parentMovExtrasOwnSub = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentMovieExtrasOwnSubtitleSpecialFile(names, opts.target, opts.candidate?.title) : -1
    if (parentMovExtrasOwnSub >= 0 && proveFiles([parentMovExtrasOwnSub]).verdict === 'verified') {
      return chosen([parentMovExtrasOwnSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentMovExtrasOwnSub ? [index] : []))
    }
    const franPackOwnSubSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? franchisePackOwnSubtitleSpecialSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (franPackOwnSubSp >= 0 && proveFiles([franPackOwnSubSp]).verdict === 'verified') {
      return chosen([franPackOwnSubSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== franPackOwnSubSp ? [index] : []))
    }
    const seqNumExtraPack = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? sequelNumberedExtraExactCountPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqNumExtraPack >= 0 && proveFiles([seqNumExtraPack]).verdict === 'verified') {
      return chosen([seqNumExtraPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqNumExtraPack ? [index] : []))
    }
    const pmOrdShort = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentMovieOrdinalShortInFranchisePackFile(names, opts.target, opts.candidate?.title) : -1
    if (pmOrdShort >= 0 && proveFiles([pmOrdShort]).verdict === 'verified') {
      return chosen([pmOrdShort], names.flatMap((name, index) => isVideoFilePath(name) && index !== pmOrdShort ? [index] : []))
    }
    const franParentMovSpRun = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? franchisePackParentMovieSpecialsSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franParentMovSpRun >= 0 && proveFiles([franParentMovSpRun]).verdict === 'verified') {
      return chosen([franParentMovSpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== franParentMovSpRun ? [index] : []))
    }
    const parentShortSpPrefix = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackShortSpecialsPrefixInExtrasSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title, files.map((f) => f?.length)) : -1
    if (parentShortSpPrefix >= 0 && proveFiles([parentShortSpPrefix]).verdict === 'verified') {
      return chosen([parentShortSpPrefix], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentShortSpPrefix ? [index] : []))
    }
    const parentSlotOneEpZero = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackSlotOneEpisodeZeroSpecialsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parentSlotOneEpZero >= 0 && proveFiles([parentSlotOneEpZero]).verdict === 'verified') {
      return chosen([parentSlotOneEpZero], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentSlotOneEpZero ? [index] : []))
    }
    const parentMidExtras = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentPackMidLengthExtrasSliceFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title, files.map((f) => f?.length)) : -1
    if (parentMidExtras >= 0 && proveFiles([parentMidExtras]).verdict === 'verified') {
      return chosen([parentMidExtras], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentMidExtras ? [index] : []))
    }
    const parentBonusBracket = !filenameVerified && ['OVA', 'SPECIAL', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentPackBonusBracketedOwnTitleSingleVideoFile(names, opts.target, opts.candidate?.title) : -1
    if (parentBonusBracket >= 0 && proveFiles([parentBonusBracket]).verdict === 'verified') {
      return chosen([parentBonusBracket], names.flatMap((name, index) => isVideoFilePath(name) && index !== parentBonusBracket ? [index] : []))
    }
    const preqSeqBridgeSub = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? prequelSequelBridgeExactOwnSubtitleNumberedFile(names, opts.target, opts.candidate?.title) : -1
    if (preqSeqBridgeSub >= 0 && proveFiles([preqSeqBridgeSub]).verdict === 'verified') {
      return chosen([preqSeqBridgeSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSeqBridgeSub ? [index] : []))
    }
    const franParentOvaSp = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? franchisePackParentOvaSubfolderExactSpecialsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franParentOvaSp >= 0 && proveFiles([franParentOvaSp]).verdict === 'verified') {
      return chosen([franParentOvaSp], names.flatMap((name, index) => isVideoFilePath(name) && index !== franParentOvaSp ? [index] : []))
    }
    const franNumOwnOva = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target && opts.candidate
      ? franchisePackNumberedOwnOvaTitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franNumOwnOva >= 0 && proveFiles([franNumOwnOva]).verdict === 'verified') {
      return chosen([franNumOwnOva], names.flatMap((name, index) => isVideoFilePath(name) && index !== franNumOwnOva ? [index] : []))
    }
    const parDistWords = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentPackExtrasSubfolderDistinctiveOwnWordsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parDistWords >= 0 && proveFiles([parDistWords]).verdict === 'verified') {
      return chosen([parDistWords], names.flatMap((name, index) => isVideoFilePath(name) && index !== parDistWords ? [index] : []))
    }
    const preqSpTag = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? prequelPackCountedOnSpTagRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqSpTag >= 0 && proveFiles([preqSpTag]).verdict === 'verified') {
      return chosen([preqSpTag], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqSpTag ? [index] : []))
    }
    const parenGlossPack = !filenameVerified && opts.target && opts.candidate
      ? parenGlossCollapsedSeasonPackFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parenGlossPack >= 0 && proveFiles([parenGlossPack]).verdict === 'verified') {
      return chosen([parenGlossPack], names.flatMap((name, index) => isVideoFilePath(name) && index !== parenGlossPack ? [index] : []))
    }
    const movParentOwnTok = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? movieParentExtrasOwnDistinctiveTokenFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movParentOwnTok >= 0 && proveFiles([movParentOwnTok]).verdict === 'verified') {
      return chosen([movParentOwnTok], names.flatMap((name, index) => isVideoFilePath(name) && index !== movParentOwnTok ? [index] : []))
    }
    const franSeasonContEx = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchisePackSeasonOrdinalContinuousExtrasSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSeasonContEx >= 0 && proveFiles([franSeasonContEx]).verdict === 'verified') {
      return chosen([franSeasonContEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSeasonContEx ? [index] : []))
    }
    const parSubKindRun = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentSubfolderCountedOnKindRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parSubKindRun >= 0 && proveFiles([parSubKindRun]).verdict === 'verified') {
      return chosen([parSubKindRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parSubKindRun ? [index] : []))
    }
    const movPrologueNoun = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? moviePrologueFolderSharedProperNounFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movPrologueNoun >= 0 && proveFiles([movPrologueNoun]).verdict === 'verified') {
      return chosen([movPrologueNoun], names.flatMap((name, index) => isVideoFilePath(name) && index !== movPrologueNoun ? [index] : []))
    }
    const franVerbSuffix = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchiseExtrasSubfolderVerbatimOwnSuffixFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franVerbSuffix >= 0 && proveFiles([franVerbSuffix]).verdict === 'verified') {
      return chosen([franVerbSuffix], names.flatMap((name, index) => isVideoFilePath(name) && index !== franVerbSuffix ? [index] : []))
    }
    const movPairedShort = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? moviePairedShortsFolderByMovieOrdinalFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (movPairedShort >= 0 && proveFiles([movPairedShort]).verdict === 'verified') {
      return chosen([movPairedShort], names.flatMap((name, index) => isVideoFilePath(name) && index !== movPairedShort ? [index] : []))
    }
    const parDedPartRun = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentExtrasDedicatedPartRunSubfolderFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parDedPartRun >= 0 && proveFiles([parDedPartRun]).verdict === 'verified') {
      return chosen([parDedPartRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== parDedPartRun ? [index] : []))
    }
    const parBdRemuxSub = !filenameVerified && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentBdRemuxOwnSubtitleSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parBdRemuxSub >= 0 && proveFiles([parBdRemuxSub]).verdict === 'verified') {
      return chosen([parBdRemuxSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parBdRemuxSub ? [index] : []))
    }
    const preqDiscEx = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? prequelDiscPackCodedExFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqDiscEx >= 0 && proveFiles([preqDiscEx]).verdict === 'verified') {
      return chosen([preqDiscEx], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqDiscEx ? [index] : []))
    }
    const franSubUniq = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchiseSubseriesSubfolderUniqueSubtitleWordsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSubUniq >= 0 && proveFiles([franSubUniq]).verdict === 'verified') {
      return chosen([franSubUniq], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSubUniq ? [index] : []))
    }
    const anthYearSub = !filenameVerified && ['OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? anthologyYearSubfolderOwnEpisodeSubtitlesFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (anthYearSub >= 0 && proveFiles([anthYearSub]).verdict === 'verified') {
      return chosen([anthYearSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== anthYearSub ? [index] : []))
    }
    const preqLitSub = !filenameVerified && ['TV', 'TV_SHORT'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? prequelNamedPackOwnLiteralSubfolderRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqLitSub >= 0 && proveFiles([preqLitSub]).verdict === 'verified') {
      return chosen([preqLitSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqLitSub ? [index] : []))
    }
    const franSpecBag = !filenameVerified && ['SPECIAL', 'OVA', 'MOVIE', 'ONA', 'TV_SHORT'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchiseSpecialsSubfolderWordBagOwnSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franSpecBag >= 0 && proveFiles([franSpecBag]).verdict === 'verified') {
      return chosen([franSpecBag], names.flatMap((name, index) => isVideoFilePath(name) && index !== franSpecBag ? [index] : []))
    }
    const parBonusComp = !filenameVerified && ['SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentBonusCompiledSubtitleSeasonDisambiguatedFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parBonusComp >= 0 && proveFiles([parBonusComp]).verdict === 'verified') {
      return chosen([parBonusComp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parBonusComp ? [index] : []))
    }
    const parSpecFlash = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentSpecialBonusOmakeFlashSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parSpecFlash >= 0 && proveFiles([parSpecFlash]).verdict === 'verified') {
      return chosen([parSpecFlash], names.flatMap((name, index) => isVideoFilePath(name) && index !== parSpecFlash ? [index] : []))
    }
    const parOnaSpec = !filenameVerified && formatOf(opts.target) === 'ONA' && opts.target && opts.candidate
      ? parentOnaSpecialsSubfolderCountedOnRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parOnaSpec >= 0 && proveFiles([parOnaSpec]).verdict === 'verified') {
      return chosen([parOnaSpec], names.flatMap((name, index) => isVideoFilePath(name) && index !== parOnaSpec ? [index] : []))
    }
    const franOvaWords = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? franchiseOvaSubfolderUniqueOwnEpisodeWordsFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franOvaWords >= 0 && proveFiles([franOvaWords]).verdict === 'verified') {
      return chosen([franOvaWords], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOvaWords ? [index] : []))
    }
    const seqTvSpecSub = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? sequelTvSpecialsSubfolderOwnSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (seqTvSpecSub >= 0 && proveFiles([seqTvSpecSub]).verdict === 'verified') {
      return chosen([seqTvSpecSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== seqTvSpecSub ? [index] : []))
    }
    const parSpecVerbSub = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentSpecialsFolderVerbatimOwnSubtitleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parSpecVerbSub >= 0 && proveFiles([parSpecVerbSub]).verdict === 'verified') {
      return chosen([parSpecVerbSub], names.flatMap((name, index) => isVideoFilePath(name) && index !== parSpecVerbSub ? [index] : []))
    }
    const parSpecStemSingle = !filenameVerified && ['TV_SHORT', 'SPECIAL', 'OVA', 'ONA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentSpecialCompiledOwnStemSpecialSingleVideoFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parSpecStemSingle >= 0 && proveFiles([parSpecStemSingle]).verdict === 'verified') {
      return chosen([parSpecStemSingle], names.flatMap((name, index) => isVideoFilePath(name) && index !== parSpecStemSingle ? [index] : []))
    }
    const parSpecDedOwn = !filenameVerified && formatOf(opts.target) === 'SPECIAL' && opts.target && opts.candidate
      ? parentSpecialsDedicatedPackEpisodeTitleOwnFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parSpecDedOwn >= 0 && proveFiles([parSpecDedOwn]).verdict === 'verified') {
      return chosen([parSpecDedOwn], names.flatMap((name, index) => isVideoFilePath(name) && index !== parSpecDedOwn ? [index] : []))
    }
    const parBonusOwnEp = !filenameVerified && ['SPECIAL', 'OVA'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? parentBonusOwnEpisodeTitleSeasonDisambiguatedFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (parBonusOwnEp >= 0 && proveFiles([parBonusOwnEp]).verdict === 'verified') {
      return chosen([parBonusOwnEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== parBonusOwnEp ? [index] : []))
    }
    const franOvaQual = !filenameVerified && formatOf(opts.target) === 'OVA' && opts.target && opts.candidate
      ? franchisePackOvaSubfolderExactCountQualifierFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (franOvaQual >= 0 && proveFiles([franOvaQual]).verdict === 'verified') {
      return chosen([franOvaQual], names.flatMap((name, index) => isVideoFilePath(name) && index !== franOvaQual ? [index] : []))
    }
    const ownLitMixedOna = !filenameVerified && ['ONA', 'OVA', 'SPECIAL'].includes(formatOf(opts.target)) && opts.target && opts.candidate
      ? ownLiteralExactCountOnaInMixedBundleFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (ownLitMixedOna >= 0 && proveFiles([ownLitMixedOna]).verdict === 'verified') {
      return chosen([ownLitMixedOna], names.flatMap((name, index) => isVideoFilePath(name) && index !== ownLitMixedOna ? [index] : []))
    }
    const mapSeasonAbsOff = !filenameVerified && formatOf(opts.target) === 'TV' && opts.target && opts.candidate
      ? mappedSeasonSubfolderTitledAbsOffsetFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (mapSeasonAbsOff >= 0 && proveFiles([mapSeasonAbsOff]).verdict === 'verified') {
      return chosen([mapSeasonAbsOff], names.flatMap((name, index) => isVideoFilePath(name) && index !== mapSeasonAbsOff ? [index] : []))
    }
    const preqTotSeq = !filenameVerified && opts.target && opts.candidate
      ? prequelTotalSpanSequelRunFile(names, opts.target, [Number(opts.target?.nextEpisode)], opts.candidate?.title) : -1
    if (preqTotSeq >= 0 && proveFiles([preqTotSeq]).verdict === 'verified') {
      return chosen([preqTotSeq], names.flatMap((name, index) => isVideoFilePath(name) && index !== preqTotSeq ? [index] : []))
    }
    const numberedMoviePart = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? numberedMoviePartSeriesFile(names, opts.target) : -1
    if (numberedMoviePart >= 0 && proveFiles([numberedMoviePart]).verdict === 'verified') {
      return chosen([numberedMoviePart], names.flatMap((name, index) => isVideoFilePath(name) && index !== numberedMoviePart ? [index] : []))
    }
    const nativeBonusMovie = !filenameVerified && formatOf(opts.target) === 'MOVIE' && opts.target && opts.candidate
      ? nativeAndBonusProvenMovieFile(names, opts.target, opts.candidate?.title) : -1
    if (nativeBonusMovie >= 0 && proveFiles([nativeBonusMovie]).verdict === 'verified') {
      return chosen([nativeBonusMovie], names.flatMap((name, index) => isVideoFilePath(name) && index !== nativeBonusMovie ? [index] : []))
    }
    const halfEpRun = !filenameVerified && opts.target && opts.candidate
      ? halfEpisodeRunFile(names, opts.target, wantedEpisodes, opts.candidate?.title) : -1
    if (halfEpRun >= 0 && proveFiles([halfEpRun]).verdict === 'verified') {
      return chosen([halfEpRun], names.flatMap((name, index) => isVideoFilePath(name) && index !== halfEpRun ? [index] : []))
    }
    const contTitled = !filenameVerified && opts.target && opts.candidate
      ? continuousTitledSeasonFile(names, opts.target, [opts.candidate?.title, Array.isArray(manifest) ? null : manifest?.name]) : -1
    if (contTitled >= 0 && proveFiles([contTitled]).verdict === 'verified') {
      return chosen([contTitled], names.flatMap((name, index) => isVideoFilePath(name) && index !== contTitled ? [index] : []))
    }
    const letteredVol = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? letteredVolumeExtraFile(names, opts.target, wantedEpisodes, [opts.candidate?.title, Array.isArray(manifest) ? null : manifest?.name]) : -1
    if (letteredVol >= 0 && proveFiles([letteredVol]).verdict === 'verified') {
      return chosen([letteredVol], names.flatMap((name, index) => isVideoFilePath(name) && index !== letteredVol ? [index] : []))
    }
    const standaloneS0 = !filenameVerified && selectionOpts.extrasTarget && opts.target && opts.candidate
      ? standaloneSeasonZeroRunFile(names, opts.target, wantedEpisodes, opts.candidate?.title) : -1
    if (standaloneS0 >= 0 && proveFiles([standaloneS0]).verdict === 'verified') {
      return chosen([standaloneS0], names.flatMap((name, index) => isVideoFilePath(name) && index !== standaloneS0 ? [index] : []))
    }
    const mirroredPick = !filenameVerified && opts.target && opts.candidate
      ? mirroredQualityFolderFile(names, opts.target, wantedEpisodes) : -1
    if (mirroredPick >= 0 && proveFiles([mirroredPick]).verdict === 'verified') {
      return chosen([mirroredPick], names.flatMap((name, index) => isVideoFilePath(name) && index !== mirroredPick ? [index] : []))
    }
    const partEp = !filenameVerified && opts.target && opts.candidate
      ? partEpisodeRunFile(names, opts.target, wantedEpisodes) : -1
    if (partEp >= 0 && proveFiles([partEp]).verdict === 'verified') {
      return chosen([partEp], names.flatMap((name, index) => isVideoFilePath(name) && index !== partEp ? [index] : []))
    }
    const sameFolderFranchise = (picked) => {
      const dir = names[picked].slice(0, names[picked].lastIndexOf('/') + 1)
      return names.every((name, index) => !isVideoFilePath(name) || index === picked ||
        name.slice(0, name.lastIndexOf('/') + 1) !== dir || namesFranchise(name, opts.target))
    }
    const soleSubExtra = !filenameVerified && selectionOpts.extrasTarget && Number(opts.target?.episodes) === 1 && Number(opts.target?.nextEpisode) === 1 && opts.target && opts.candidate
      ? soleOwnSubtitleVideo(names, opts.target) : null
    const soleSubIdx = soleSubExtra ? names.indexOf(soleSubExtra) : -1
    if (soleSubIdx >= 0 && sameFolderFranchise(soleSubIdx) && proveFiles([soleSubIdx]).verdict === 'verified') {
      return chosen([soleSubIdx], names.flatMap((name, index) => isVideoFilePath(name) && index !== soleSubIdx ? [index] : []))
    }
    if (!filenameVerified && selectionOpts.extrasTarget && Number(opts.target?.episodes) === 1 && Number(opts.target?.nextEpisode) === 1 && opts.target && opts.candidate) {
      const kindVids = names.flatMap((name, index) => isVideoFilePath(name) && wordsNameExtraKind(name.split('/').pop()) ? [index] : [])
      if (kindVids.length >= 1 && kindVids.length <= 24) {
        const provenKind = kindVids.filter((index) => sameFolderFranchise(index) && proveFiles([index]).verdict === 'verified')
        if (provenKind.length === 1) {
          return chosen(provenKind, names.flatMap((name, index) => isVideoFilePath(name) && index !== provenKind[0] ? [index] : []))
        }
      }
    }
    // A multi-episode extra numbered as a run of its own (`Carnival Phantasm/[DB]Carnival Phantasm_-_01`, its specials beside it or in
    // `Extras/`): when the extra's reading proved nothing, the plain numbered selection, of which exactly one file the full oracle
    // proves alone. A one-episode extra keeps its kind's reading: a plain `- 01` beside it is its parent's episode 1; so does any extra in
    // its parent's pack (`extraParentPack`: more plain numbers than the extra has episodes), unless the one proven file sits in a folder
    // of its own no other numbered file shares (`Hetalia Fan Disc - 2` in `Fan Disc/` beside `Axis Powers/Hetalia Axis Powers - 02`).
    const root = torrentRootFolder(names)
    const parentPack = selectionOpts.extrasTarget && opts.target &&
      extraParentPack(names, (index) => root ? names[index].slice(root.length + 1) : names[index], wantedEpisodes, opts.target)
    if (!filenameVerified && selectionOpts.extrasTarget && Number(opts.target?.episodes) > 1 && opts.target && opts.candidate) {
      const plainSelection = seasonalWantedFileSelection(names, wantedEpisodes, { ...selectionOpts, extrasTarget: false, extrasKind: null })
      const dir = (index) => names[index].slice(0, names[index].lastIndexOf('/') + 1)
      const proven = plainSelection.selectedFileIndexes.filter((index) => proveFiles([index]).verdict === 'verified')
      // A folder of its own: the parent's videos sit elsewhere, and this folder holds no more videos than the extra has episodes (a bonus or
      // two aside). One folder holding the whole batch (`[ASW] Hetalia World Stars - 01..12`) is the parent's, whatever its one match.
      const videosIn = (folder) => names.filter((name) => isVideoFilePath(name) && name.slice(0, name.lastIndexOf('/') + 1) === folder).length
      const ownFolder = proven.length === 1 && plainSelection.selectedFileIndexes.every((index) => index === proven[0] || dir(index) !== dir(proven[0])) &&
        dir(proven[0]) !== (root ? `${root}/` : '') && videosIn(dir(proven[0])) <= Number(opts.target.episodes) + 2 &&
        names.some((name) => isVideoFilePath(name) && !name.startsWith(dir(proven[0])))
      if (proven.length === 1 && (!parentPack || ownFolder)) {
        return chosen(proven, [...new Set([...filenameSelection.rejectedFileIndexes, ...plainSelection.rejectedFileIndexes,
          ...plainSelection.selectedFileIndexes])].filter((index) => index !== proven[0]))
      }
    }
    // A torrent holding a single video has nothing else to deliver: when the filename reader finds no episode in it (a film, a
    // four-digit episode), reads the requested one or the file states a range holding it (`- 376-377`), it is selected whenever the
    // full manifest oracle proves it for the requested episode. Never turn an empty multi-episode selection or a multi-video pack into
    // this fallback, nor a file the reader rejected with no number or read only another episode in (`White Album 2 - 07` for episode
    // 4).
    const videoIndexes = names.flatMap((name, index) => isVideoFilePath(name) ? [index] : [])
    // A prologue key a group numbers `00` (`prologueFirstKey`), which no number asked for reads: the one video the oracle proves alone.
    // Where the number asked for read files that proved nothing (`1x01`, `Ep01`: TVDB's S01E01, the key after the prologue), only a
    // file in the prologue's slot (`1x00`, `Ep00`, `- 00`) or spelling the key's own title is tried.
    if (!filenameVerified && prologueFirstKey(opts.target) && opts.candidate && videoIndexes.length > 1) {
      const slot = filenameSelection.selectedFileIndexes.length ? videoIndexes.filter((index) => prologueSlotPath(names[index], opts.target))
        : videoIndexes.length <= MOVIE_PROOF_LIMIT ? videoIndexes : []
      const proven = slot.filter((index) => proveFiles([index]).verdict === 'verified')
      if (proven.length === 1) return chosen(proven, videoIndexes.filter((index) => index !== proven[0]))
    }
    const movie = formatOf(opts.target) === 'MOVIE'
    const onlyWork = (movie || Number(opts.target?.episodes) === 1) && Number(opts.target?.nextEpisode) === 1
    const only = names[videoIndexes[0]] || ''
    const read = episodesFromFileName(only, selectionOpts.extrasTarget ? { allowContentExtras: true } : { target: opts.target })
    const fileSpan = releaseEpisodeSpan(only.split(/[\\/]/).pop(), selectionOpts.targetTitles)
    const holds = (lo, hi) => wantedEpisodes.some((episode) => episode >= lo && episode <= hi)
    const continuousTargetEp = formatOf(opts.target) === 'ONA' && Number(opts.target?.chainEpisodes) > 0 && Number(opts.target?.nextEpisode) >= 1
      ? Number(opts.target.chainEpisodes) + Number(opts.target.nextEpisode) : 0
    const declaredContEp = declaredContinuedEpisodeNumber(opts.target)?.absEp || 0
    const soleProof = !filenameSelection.selectedFileIndexes.length && videoIndexes.length === 1 && (wantedEpisodes.length <= 1 || (onlyWork && oneKey) || (movie && !read.length)) && opts.candidate &&
        (onlyWork || (read.length ? read.some((episode) => holds(episode, episode) || (continuousTargetEp > 0 && episode === continuousTargetEp) || (declaredContEp > 0 && episode === declaredContEp)) : !filenameSelection.rejectedFileIndexes.length) ||
          (fileSpan && holds(fileSpan.lo, fileSpan.hi)) || (prologueFirstKey(opts.target) && holds(1, 1)))
      ? proveFiles(videoIndexes) : null
    if (soleProof && (soleProof.verdict === 'verified' || (!(soleProof.conflicts || []).length && soleProof.selectedFiles?.[0]?.verification?.nativeNumbered))) {
      return chosen(videoIndexes, [])
    }
    const folder = (index) => names[index].slice(0, names[index].lastIndexOf('/') + 1)
    if (!filenameVerified && movie && Number(opts.target?.nextEpisode) === 1 && opts.candidate && videoIndexes.length > 1) {
      // A supplement by its folder (`Extras/`), by its own name's note (`- Documentary`, `[Menu]`, `- Trailer`) or as the feature's
      // name with words after it (`Show - Clean ED` beside `Show`) is no feature.
      const videoNames = videoIndexes.map((other) => names[other])
      const mainVideos = videoIndexes.filter(index => !pathIsDedicatedMovieSupplement(names[index]) && !extraMarkedPath(names[index], opts.target) &&
        !plainTwinTail(names[index], videoNames))
      // Of several such videos (a film beside its commercials and a special in folders of their own, or beside a related film
      // its own name sets apart), the one video the full oracle proves on its own is the feature; not one beside a video of its
      // folder no name explains (`Unrelated Movie.mkv`: a mixed pack).
      const apart = (feature) => mainVideos.every((index) => {
        if (index === feature || folder(index) !== folder(feature)) return true
        const cand = verifyBenchmarkCandidate({ title: names[index].split('/').pop() }, opts.target)
        return cand.verdict === 'contradicted' || (namesFranchise(names[index], opts.target) && !cand.matchedAlias)
      })
      const proven = mainVideos.length === 1 ? mainVideos.filter((index) => proveFiles([index]).verdict === 'verified')
        : mainVideos.length <= MOVIE_PROOF_LIMIT ? mainVideos.filter((index) => proveFiles([index]).verdict === 'verified' && apart(index)) : []
      if (proven.length === 1) return chosen(proven, videoIndexes.filter(index => index !== proven[0]))
      // Two same-folder copies of the exact same film stem differing only by container (`.mkv` vs a <1/10th-size `.mp4` preview):
      // when both independently verify, pick the primary full-size copy.
      if (mainVideos.length === 2 && folder(mainVideos[0]) === folder(mainVideos[1])) {
        const stemOf = (idx) => names[idx].replace(/\.[a-z0-9]{2,4}$/i, '')
        const len0 = Number(files[mainVideos[0]]?.length) || 0
        const len1 = Number(files[mainVideos[1]]?.length) || 0
        if (stemOf(mainVideos[0]) === stemOf(mainVideos[1]) && len0 > 0 && len1 > 0 &&
            (len0 >= len1 * 10 || len1 >= len0 * 10) &&
            mainVideos.every((idx) => proveFiles([idx]).verdict === 'verified')) {
          const big = len0 >= len1 ? mainVideos[0] : mainVideos[1]
          return chosen([big], videoIndexes.filter(index => index !== big))
        }
      }
    }
    // A one-episode extra no number names in a package of many works (`Kuroko No Basket OVA/… OVA Would You Like To Chat.mkv` in a
    // franchise box): the one video whose own name the listing verifier proves the extra by, and the full oracle with it; not one
    // beside a video of its folder naming no work of the franchise (`Opaque.mkv`: a mixed pack).
    if (!filenameSelection.selectedFileIndexes.length && selectionOpts.extrasTarget && onlyWork && opts.candidate && videoIndexes.length > 1) {
      const proven = videoIndexes.filter((index) => verifyBenchmarkCandidate({ title: names[index].split('/').pop() }, opts.target).verdict === 'verified')
      if (proven.length === 1 && videoIndexes.every((index) => index === proven[0] || folder(index) !== folder(proven[0]) || namesFranchise(names[index], opts.target)) &&
          proveFiles(proven).verdict === 'verified') return chosen(proven, videoIndexes.filter(index => index !== proven[0]))
    }
    // Nothing chosen by name proves a series target: of the videos stating one of its key's numbers (its own, mapped, absolute,
    // counted-on or pack number), in a season the target is (no season stated, its frozen one, or its own: an own title's season,
    // `ownTitleSeasonNamed`, or its own part stated as one, `partSeason`: `2nd Season/GATE - 13` and `GATE S2/... S2 - 01` for `GATE
    // Part 2` key 1, which the selector's season veto set aside), the one the full oracle proves on its own is the target's file.
    // Never two proven, never a fan re-dub, credits or a supplement, never another stated season (`Rayearth 01-20/... S01E01` for
    // `Rayearth II`, TVDB's season 2: the oracle does not veto every stated season). An extra's numbers are its kind's to read (a
    // TV-slot `4` is no OVA's `- 04`), and a film keeps its feature's own proof above.
    if (!filenameVerified && opts.target && opts.candidate && !movie && !selectionOpts.extrasTarget && wantedEpisodes.length === 1 && videoIndexes.length > 1) {
      const keys = new Set([...wantedEpisodes, opts.target.nextEpisode, opts.target.mappedEpisode, opts.target.absoluteEpisode,
        continuousPack?.status === 'mapped' ? continuousPack.packEpisode : null, ...countedOnNumbers(opts.target),
        ...(opts.target.weeklyRelease?.counted || []).map((count) => count.number), ...packEpisodesOf()]
        .map(Number).filter((value) => Number.isInteger(value) && (value > 0 || (value === 0 && zeroEpisodeTarget(opts.target)))))
      const hinted = Number(selectionOpts.seasonHint)
      const published = releasePublishedAt(opts.candidate)
      const ownSeason = (segment, season) => season === hinted || ownTitleSeasonNamed(segment, opts.target) === season || partSeason(opts.target, season, published)
      const statedSeasons = (path) => filePathSegments(path).flatMap((segment, i, all) => {
        const seasons = i === all.length - 1 ? [seasonTokenFromReleaseTitle(segment.replace(/_/g, ' '))].filter(Boolean) : explicitDirectorySeasons(segment)
        return seasons.length === 1 ? [{ segment, season: seasons[0] }] : []
      })
      // A first season's `S01E73` carrying the target's own franchise-absolute number (a catalog counting every season on as its first) is
      // left to the full oracle, which takes it only where the pack's name runs those numbers (`S01E66-E87 (Part 3)`).
      const absNo = Number(opts.target.absoluteEpisode)
      const absoluteFirst = (path) => absNo > Number(opts.target.nextEpisode) &&
        new RegExp(String.raw`(?:^|[^A-Za-z0-9])S0?1E0*${absNo}(?!\d)`, 'i').test(path.split('/').pop())
      // A file its folder's own episode titles place at the key (`packNumberingOffsets` marked `titled`), under folders stating the
      // season the catalogue files that key in (`mappedSeason`), where the entry itself reads as a first season: a collection of one
      // long entry cut by TVDB's seasons (`Season 04 - Johto League Champions Episodes/Pokemon - 177 - Wings N Things` for key 179 of
      // Pokémon's 276). The file check lifts the same season doubt for it (`titledKeySeason`, benchmarkVerifier.js).
      const keySeason = Number(opts.target.mappedSeason)
      const titledKeySeason = (path) => hinted === 1 && keySeason > 1 && packNumberingOffsets(opts.target, paths, path)?.titled === true &&
        statedSeasons(path).length > 0 && statedSeasons(path).every(({ season }) => season === keySeason)
      const inTargetSeason = (path) => !(hinted > 0) || absoluteFirst(path) || statedSeasons(path).every(({ segment, season }) => ownSeason(segment, season)) || titledKeySeason(path)
      // Check the episode number first so derivative/credits/supplement/season checks only run on files carrying one of `keys`.
      const keyed = videoIndexes.filter((index) =>
        episodesFromFileName(names[index], { target: opts.target }).some((episode) => keys.has(episode)) &&
        !pathIsDerivativeWork(names[index], selectionOpts.targetTitles) &&
        !pathIsDedicatedCredits(names[index], selectionOpts.targetTitles) && !pathIsSupplementaryContent(names[index], selectionOpts.targetTitles) &&
        !pathIsDedicatedNonEpisodeContent(names[index], selectionOpts.targetTitles) && inTargetSeason(paths[index]))
      const tried = keyed.length <= MOVIE_PROOF_LIMIT ? keyed : []
      const proven = tried.filter((index) => !filenameSelection.selectedFileIndexes.includes(index) || filenameSelection.selectedFileIndexes.length > 1)
        .filter((index) => proveFiles([index]).verdict === 'verified')
      if (proven.length === 1) return chosen(proven, videoIndexes.filter((index) => index !== proven[0]), { provenAlone: true })
      // R171-2: Multi-part split of a single episode in the same folder (`S01E01 - Part 1.mkv`, `S01E01 - Part 2.mkv`):
      // when 2..4 proven files share the exact same folder and base stem before `Part 1..K` (contiguous 1..K, no dupes),
      // select the `Part 1` file so the episode starts cleanly from Part 1.
      if (proven.length >= 2 && proven.length <= 4 && proven.every((index) => folder(index) === folder(proven[0]))) {
        const partMap = new Map()
        let baseStem = null
        let splitOk = true
        for (const index of proven) {
          const leafNoExt = names[index].split('/').pop().replace(/\.[a-z0-9]{2,4}$/i, '').trim()
          const pm = /^(.+?)(?:[\s._]*[-–—][\s._]*|[\s._]+|\s*\()\s*part[\s._]*0*([1-4])\s*\)?$/i.exec(leafNoExt)
          if (!pm) { splitOk = false; break }
          const stem = pm[1].replace(/[\s._-]+$/g, '').toLowerCase()
          const partNum = Number(pm[2])
          if (!stem || (baseStem !== null && stem !== baseStem) || partMap.has(partNum)) { splitOk = false; break }
          baseStem = stem
          partMap.set(partNum, index)
        }
        if (splitOk && partMap.size === proven.length) {
          let contiguous = true
          for (let p = 1; p <= proven.length; p++) {
            if (!partMap.has(p)) { contiguous = false; break }
          }
          if (contiguous) {
            const part1 = partMap.get(1)
            return chosen([part1], videoIndexes.filter((index) => index !== part1), { provenAlone: true })
          }
        }
      }
    }
    return { ...filenameSelection, selectionVetoed: !filenameSelection.selectedFileIndexes.length && (filenameSelection.rejectedFileIndexes.length > 0 || !!targetRequest),
      usedFileIndexHint: false, fileIndexHintStatus: hint.fileIndexHintStatus }
  }

  const hintedStructural = seasonallySafeFileIndexes(names, hint.selectedFileIndexes, wantedEpisodes, selectionOpts)
  const target = opts?.target
  const candidateTitle = String(opts?.candidate?.title || '').trim()
  const infoHash = String(opts?.candidate?.infoHash || '').trim()
  const hintHasNoOracleConflict = !(hintedStructural.rejectedFileIndexes.length === 0 && target && candidateTitle) || !(verifyBenchmarkTorrentManifest(
    { title: candidateTitle, guid: opts.candidate?.guid, isPack: !!opts.candidate.isPack, ...(infoHash ? { infoHash } : {}) }, target,
    Array.isArray(manifest) ? { files } : manifest, { catalogReference: opts.catalogReference, selectedFileIndexes: hint.selectedFileIndexes,
      wholePackFallback: false, usedFileIndexHint: true, fileIndexHintStatus: hint.fileIndexHintStatus }).conflicts || []).length
  if (hintedStructural.rejectedFileIndexes.length === 0 && hintHasNoOracleConflict) {
    return { selectedFileIndexes: hintedStructural.selectedFileIndexes, rejectedFileIndexes: [], selectionVetoed: false, usedFileIndexHint: true,
      fileIndexHintStatus: hint.fileIndexHintStatus }
  }

  // Reuse the complete ordinary path, including oracle vetoes and verified mapped
  // episode/movie recovery. A rejected hint must not bypass those checks.
  // A rejected explicit provider path is positive contrary evidence even if its numbering
  // does not yield an ordinary filename candidate. Never turn that into a whole-pack grab.
  const filenameSelection = seasonalManifestIntentFileSelection(manifest, { ...intent, fileIndexHints: [] }, opts)
  return { ...filenameSelection, selectionVetoed: !filenameSelection.selectedFileIndexes.length, usedFileIndexHint: false,
    fileIndexHintStatus: 'unsafe_provider_path', providerHintRejected: true }
}

/**
 * Replay the torrent worker's selected-video set over an immutable torrent manifest.
 *
 * An empty, non-contradictory name match has the same semantics as
 * `WebTorrentClient.selectWantedFiles`: the client selects the whole torrent. The audit
 * records just its video subset (the user-facing delivery surface) plus `wholePackFallback`,
 * so a report cannot mistake that fallback for a clean single-file selection. An explicit
 * selection veto is different: it selects no video rather than broadening an unsafe choice.
 *
 * @param {import('./types.js').GrabTarget} target
 * @param {string} releaseTitle
 * @param {{ files?: Array<{path?: string, name?: string}> } | null | undefined} manifest
 * @param {{ format?: string | null, resolvedEpisode?: number | null, fileIndexHints?: Array<{ index: number, path?: string, source?: string }>, pubDate?: string | number | null, listingRow?: any }} [opts]
 * `listingRow`: the search row, for SeaDex's listing of the target's id it carries (`seadexProvenFileIndex`).
 * @returns {{ deliveryPlan: ReturnType<typeof seasonalDeliveryPlan>, selectedFileIndexes: number[], wholePackFallback: boolean, selectionVetoed?: boolean, usedFileIndexHint?: boolean, fileIndexHintStatus?: string, providerHintRejected?: boolean }}
 */
export function seasonalManifestDeliverySelection (target, releaseTitle, manifest, opts = {}) {
  const deliveryPlan = seasonalDeliveryPlan(target, releaseTitle, opts)
  if (!manifest) {
    return { deliveryPlan, selectedFileIndexes: [], wholePackFallback: false }
  }
  const names = (manifest.files || []).map(fileName)
  // Proof outside the name picks the file itself: the one the release index hash-proves as the target's episode, else the one video
  // spelling the episode's own title (`episodeTitleProof`); the verifier still judges it.
  const provenIndex = hashProvenFileIndex(target, manifest.infoHash, manifest.files || [], isVideoFilePath)
  const titled = provenIndex < 0 ? episodeTitleProofIndexes(names, target, String(releaseTitle || manifest.name || '')) : []
  const bracketedIndex = provenIndex < 0 && !titled.length ? bracketedEpisodeTitleIndex(names, target, String(releaseTitle || manifest.name || '')) : -1
  if (provenIndex >= 0 || titled.length === 1 || bracketedIndex >= 0) {
    return { deliveryPlan, selectedFileIndexes: [provenIndex >= 0 ? provenIndex : titled.length === 1 ? titled[0] : bracketedIndex], wholePackFallback: false,
      proofSelected: provenIndex >= 0 ? 'hash' : 'title' }
  }
  // The file SeaDex's listing for the target's id names as the key (`seadexProvenFileIndex`, the row's own `sourceFiles`).
  const seadexIndex = opts.listingRow ? seadexProvenFileIndex(opts.listingRow, target, manifest.files || []) : -1
  if (seadexIndex >= 0) return { deliveryPlan, selectedFileIndexes: [seadexIndex], wholePackFallback: false, proofSelected: 'seadex' }
  // An extra's file filed in its place among the parent's TVDB specials, the pack numbering them as TVDB does (`parentSlotFileIndex`).
  const slotIndex = parentSlotFileIndex(target, names, [manifest.name, releaseTitle])
  if (slotIndex >= 0) return { deliveryPlan, selectedFileIndexes: [slotIndex], wholePackFallback: false, proofSelected: 'parent_slot' }
  // An extra of a few episodes filed in the parent's season 0 under its own title and part number (`ownTitledPartFileIndex`).
  const partIndex = ownTitledPartFileIndex(target, names)
  if (partIndex >= 0) return { deliveryPlan, selectedFileIndexes: [partIndex], wholePackFallback: false, proofSelected: 'own_title_part' }
  const intentSelection = seasonalManifestIntentFileSelection(manifest, deliveryPlan, {
    target,
    // The listing row's publication date: the verifier reads calendar facts against it.
    candidate: { title: releaseTitle, infoHash: manifest?.infoHash, guid: opts.candidateGuid, ...(opts.pubDate ? { pubDate: opts.pubDate } : {}),
      // The group's own listing rows a reading rests on (`groupListing`).
      ...(Array.isArray(opts.groupListing) ? { groupListing: opts.groupListing } : {}) },
    catalogReference: opts.catalogReference
  })
  const matches = intentSelection.selectedFileIndexes
  const selectionVetoed = intentSelection.selectionVetoed
  const videoIndexes = names.flatMap((name, index) => isVideoFilePath(name) ? [index] : [])
  return {
    deliveryPlan,
    selectedFileIndexes: matches.length ? matches : (selectionVetoed ? [] : videoIndexes),
    wholePackFallback: !selectionVetoed && matches.length === 0 && deliveryPlan.wantedEpisodes.length > 0 && videoIndexes.length > 1,
    ...(selectionVetoed ? { selectionVetoed: true } : {}),
    ...(intentSelection.parentSpecialPlace ? { parentSpecialPlace: true } : {}),
    ...(intentSelection.fileIndexHintStatus !== 'absent' ? { fileIndexHintStatus: intentSelection.fileIndexHintStatus } : {}),
    ...(intentSelection.usedFileIndexHint ? { usedFileIndexHint: true } : {}),
    ...(intentSelection.providerHintRejected ? { providerHintRejected: true } : {})
  }
}

/**
 * Produce only the *candidate* target→file associations from a staged manifest. This is
 * intentionally narrower than file selection: delivery can fall back to a provider path or
 * every extra for liveness, while an `already_local` association needs a single, explicit
 * filename episode proof. The worker adds the independent title/season oracle before it
 * publishes these candidates to `animehash`.
 *
 * @param {{ files?: Array<{path?: string, name?: string}> } | Array<{path?: string, name?: string}> | null | undefined} manifest
 * @param {unknown} intents
 * @param {{ selectedFileIndexes?: Iterable<number> | number[], infoHash?: string, catalogReferences?: Map<string, any> }} [opts]
 * `infoHash` is the worker's actual torrent hash when `manifest` is a files array;
 * it is never inferred from an intent. Catalog references are keyed by mediaId:episode.
 * @returns {{ mappings: Array<{ fileIndex: number, targetMediaId: number, targetEpisode: number }>, suppressed: Array<{ targetMediaId: number, targetEpisode: number, reason: string, fileIndexes?: number[] }> }}
 */
export function seasonalManifestTargetFileMappings (manifest, intents, opts = {}) {
  const files = filesOf(manifest)
  const selectedFileIndexes = opts?.selectedFileIndexes
  const selected = new Set(selectedFileIndexes && typeof selectedFileIndexes[Symbol.iterator] === 'function'
    ? [...selectedFileIndexes].map(Number).filter((index) => Number.isInteger(index) && index >= 0) : [])
  const rawIntents = Array.isArray(intents) ? intents : []
  const names = files.map(fileName)
  // The worker's actual torrent identity, and the manifest the runtime proofs read.
  const actualHash = normalizedInfoHash(Array.isArray(manifest) ? opts.infoHash : manifest?.infoHash)
  const runtimeManifest = { infoHash: actualHash, name: Array.isArray(manifest) ? undefined : manifest?.name, files }
  /** @type {Array<{ fileIndex: number, targetMediaId: number, targetEpisode: number }>} */
  const claims = []
  /** @type {Array<{ targetMediaId: number, targetEpisode: number, reason: string, fileIndexes?: number[] }>} */
  const suppressed = []

  for (const intent of rawIntents) {
    const target = normalizeSeasonalTargetReference(intent)
    if (!target) continue // Targetless legacy cache may still download, never certify local.
    const catalogReference = opts.catalogReferences?.get(`${target.targetMediaId}:${target.targetEpisode}`)
    const extraProof = intent?.extrasTarget ? normalizeSeasonalRuntimeProof(intent.runtimeProof, target) : null
    if (intent?.extrasTarget && (!extraProof || String(extraProof.target?.format).toUpperCase() !== 'ONA' ||
        seasonalTargetIsExtra(extraProof.target))) {
      const proof = extraProof
      const allowed = proof ? allowedSearchEpisodes(proof.target) : []
      const requested = intent.wantedEpisodes
      const validIntent = Array.isArray(requested) && requested.length > 0 &&
        requested.every(episode => Number.isInteger(episode) && episode > 0 && allowed.includes(episode)) &&
        intent.wholePackFallback !== true
      const catalogProof = proof && readCatalogReference(catalogReference, proof.candidate, proof.target, { infoHash: actualHash, files })
      const referenceMatched = catalogProof?.status === 'matched'
      const soleVideoIndex = files.flatMap((file, index) => isVideoFilePath(names[index]) ? [index] : [])
      const unnumberedStandaloneExtra = ['OVA', 'ONA'].includes(formatOf(proof?.target)) &&
        Number(proof?.target?.episodes) === 1 && Number(proof?.target?.nextEpisode) === 1 && soleVideoIndex.length === 1
      // A selector hint or candidate hash cannot stand in for the worker's actual torrent identity. Consider every video so duplicate
      // target files still veto. Filter impossible episode labels first: the full oracle walks the manifest, so running it for every
      // unrelated episode in a large pack would be quadratic. A target can allow both seasonal and absolute episode labels. The worker
      // may only claim files for the numbering actually requested by this stage intent; the other allowed label is not a duplicate of
      // the requested one.
      const catalogEpisode = catalogProof?.episodeProof
      const owned = proof && validIntent && referenceMatched && actualHash === proof.candidate.infoHash
        ? files.flatMap((file, index) => isVideoFilePath(names[index]) &&
          (proof.target.format === 'MOVIE' ||
            episodesFromFileName(names[index].replace(/\\/g, '/').split('/').at(-1), { allowContentExtras: true })
              .some(episode => requested.includes(episode) && episode > 0) ||
            (unnumberedStandaloneExtra && index === soleVideoIndex[0]) ||
            (catalogEpisode?.status === 'matched' && catalogEpisode.fileIndex === index &&
              catalogEpisode.filePath === names[index] && catalogEpisode.fileLength === file?.length)) &&
          verifySeasonalRuntimeFileMapping(proof.candidate, proof.target, runtimeManifest, index, { catalogReference }).verdict === 'verified' ? [index] : []) : []
      if (owned.length === 1 && selected.has(owned[0])) claims.push({ fileIndex: owned[0], ...target })
      else suppressed.push({ ...target, reason: owned.length > 1 ? 'multiple_explicit_target_files' : 'extra_target_requires_relation_proof',
        ...(owned.length > 1 ? { fileIndexes: owned } : {}) })
      continue
    }
    const wanted = stagedEpisodeNumbers(intent?.wantedEpisodes)
    if (!wanted.length) {
      suppressed.push({ ...target, reason: 'missing_wanted_episode' })
      continue
    }
    // `wantedEpisodeFileIndexes` has deliberate liveness fallbacks for extras. Never use a selector result alone as proof: a target
    // mapping requires an explicitly parsed episode number from this exact filename as well.
    const explicitSelected = seasonalWantedFileSelection(names, wanted, { seasonHint: intent?.seasonHint }).selectedFileIndexes
      .filter((index) => selected.has(index) && isVideoFilePath(names[index]) && episodesFromFileName(names[index]).some((episode) => wanted.includes(episode)))
    // Replay verified mapping/movie recovery with the same catalog evidence used
    // for selection, so a delivered file can become ready without a second policy.
    const proof = normalizeSeasonalRuntimeProof(intent?.runtimeProof, target)
    const continuousPack = proof ? prequelContinuousPackMapping(proof.target, names, { headlines: [proof.candidate.title, Array.isArray(manifest) ? null : manifest?.name] }) : null
    if (continuousPack?.status === 'mapped') {
      // The intent's local number names the prequel's file in this pack; only the offset
      // file can belong to the target, and only once the oracle below verifies it.
      explicitSelected.splice(0, explicitSelected.length, ...explicitSelected.filter(index =>
        episodesFromFileName(names[index]).includes(continuousPack.packEpisode)))
    }
    if (!explicitSelected.length && proof) {
      const mapped = actualHash === proof.candidate.infoHash
        ? seasonalManifestIntentFileSelection(runtimeManifest, intent, { target: proof.target, candidate: proof.candidate, catalogReference })
        : { selectedFileIndexes: [] }
      if (mapped.selectedFileIndexes.length === 1 && selected.has(mapped.selectedFileIndexes[0]) && verifyBenchmarkTorrentManifest(proof.candidate, proof.target,
        runtimeManifest, { selectedFileIndexes: mapped.selectedFileIndexes, catalogReference }).verdict === 'verified') explicitSelected.push(mapped.selectedFileIndexes[0])
    }
    // A primary ONA uses ordinary episode selection, but its worker mapping still needs the same work/season/file proof as the
    // benchmark. A filename number alone can belong to a sibling ONA in a shared pack.
    if (proof && String(proof.target?.format).toUpperCase() === 'ONA' && !seasonalTargetIsExtra(proof.target)) {
      // Unselected files the oracle would also prove for this episode still veto: a pack holding two of them does not say which one is
      // the target's. (A continuous pack's local number names the prequel's file instead.)
      const pool = continuousPack?.status === 'mapped' ? explicitSelected
        : [...new Set([...explicitSelected, ...names.flatMap((name, index) => isVideoFilePath(name) &&
          episodesFromFileName(name).some((episode) => wanted.includes(episode)) ? [index] : [])])]
      const owned = actualHash === proof.candidate.infoHash && intent.wholePackFallback !== true
        ? pool.filter(index => verifySeasonalRuntimeFileMapping(proof.candidate, proof.target, runtimeManifest, index, { catalogReference }).verdict === 'verified') : []
      explicitSelected.splice(0, explicitSelected.length, ...(owned.length === 1 && !selected.has(owned[0]) ? [] : owned))
    }
    if (explicitSelected.length === 1) claims.push({ fileIndex: explicitSelected[0], ...target })
    else suppressed.push({ ...target, reason: explicitSelected.length ? 'multiple_explicit_target_files' : 'provider_only_or_unproven_file',
      ...(explicitSelected.length ? { fileIndexes: explicitSelected } : {}) })
  }

  // An AniList target is allowed to have exactly one literal file proof. The same target can arrive through both reset and
  // mapped/absolute numbering, and those two delivery intents may resolve to different files in a pack. Picking whichever finishes
  // first would make a wrong episode look ready, so suppress the target as a whole instead.
  // Claims grouped by `key`, in first-seen order.
  const groupBy = (list, key) => list.reduce((groups, claim) => groups.set(key(claim), [...(groups.get(key(claim)) || []), claim]), new Map())
  const targetKey = (claim) => `${claim.targetMediaId}:${claim.targetEpisode}`
  const targetUniqueClaims = []
  for (const targetClaims of groupBy(claims, targetKey).values()) {
    const fileIndexes = [...new Set(targetClaims.map((claim) => claim.fileIndex))]
    const [{ targetMediaId, targetEpisode }] = targetClaims
    // Repeated equivalent intents are harmless. Keep one deterministic claim for the later cross-target/file collision check.
    if (fileIndexes.length === 1) targetUniqueClaims.push(targetClaims[0])
    else suppressed.push({ targetMediaId, targetEpisode, reason: 'multiple_files_claimed_for_target', fileIndexes })
  }
  const mappings = []
  for (const [fileIndex, fileClaims] of groupBy(targetUniqueClaims, (claim) => claim.fileIndex)) {
    if (new Set(fileClaims.map(targetKey)).size === 1) mappings.push(fileClaims[0])
    else suppressed.push(...fileClaims.map(({ targetMediaId, targetEpisode }) => ({ targetMediaId, targetEpisode, reason: 'multiple_targets_claim_same_file', fileIndexes: [fileIndex] })))
  }
  return { mappings, suppressed }
}
